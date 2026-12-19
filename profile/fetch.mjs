import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_DIR = path.join(__dirname, 'data');
const OUTPUT_PATH = path.join(DATA_DIR, 'github.json');

const GRAPHQL_ENDPOINT = 'https://api.github.com/graphql';

const QUERY = `
query($login: String!) {
  user(login: $login) {
    login
    name
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC, orderBy: { field: UPDATED_AT, direction: DESC }) {
      totalCount
      pageInfo {
        hasNextPage
      }
      nodes {
        name
        stargazerCount
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node {
              name
              color
            }
          }
        }
      }
    }
    pullRequests {
      totalCount
    }
    issues {
      totalCount
    }
    followers {
      totalCount
    }
    contributionsCollection {
      totalCommitContributions
      restrictedContributionsCount
      totalPullRequestContributions
      totalIssueContributions
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            contributionLevel
          }
        }
      }
    }
  }
}
`;

const LEVEL_MAP = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4
};

function computeStreaks(days) {
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  let longest = { count: 0, start: null, end: null };
  let run = 0;
  let runStart = null;

  for (const day of sorted) {
    if (day.count > 0) {
      if (run === 0) runStart = day.date;
      run += 1;
      if (run > longest.count) {
        longest = { count: run, start: runStart, end: day.date };
      }
    } else {
      run = 0;
      runStart = null;
    }
  }

  let current = 0;
  for (let i = sorted.length - 1; i >= 0; i -= 1) {
    const day = sorted[i];
    if (day.count > 0) {
      current += 1;
    } else if (i === sorted.length - 1) {
      // Allow today to have 0 commits without breaking yesterday's active streak
      continue;
    } else {
      break;
    }
  }

  return { longest, current };
}

function buildLanguages(repos) {
  const totals = new Map();
  for (const repo of repos) {
    const edges = repo?.languages?.edges ?? [];
    for (const edge of edges) {
      const name = edge?.node?.name;
      const size = Number(edge?.size ?? 0);
      if (!name || size <= 0) continue;
      const existing = totals.get(name) ?? { name, size: 0, color: edge?.node?.color ?? null };
      existing.size += size;
      if (!existing.color && edge?.node?.color) existing.color = edge.node.color;
      totals.set(name, existing);
    }
  }

  const grandTotal = [...totals.values()].reduce((acc, item) => acc + item.size, 0);
  if (grandTotal <= 0) return [];

  return [...totals.values()]
    .sort((a, b) => b.size - a.size || a.name.localeCompare(b.name))
    .map((item) => ({
      name: item.name,
      size: item.size,
      percentage: Number(((item.size / grandTotal) * 100).toFixed(2)),
      color: item.color
    }));
}

async function readExisting() {
  try {
    const raw = await fs.readFile(OUTPUT_PATH, 'utf8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function writeIfChanged(payload) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const existing = await readExisting();

  const stripMeta = (obj) => {
    if (!obj || typeof obj !== 'object') return obj;
    const { fetchedAt, ...rest } = obj;
    return rest;
  };

  if (existing && JSON.stringify(stripMeta(existing)) === JSON.stringify(stripMeta(payload))) {
    console.log('Dados do GitHub sem alterações — mantendo profile/data/github.json intacto.');
    return false;
  }

  const finalPayload = {
    ...payload,
    fetchedAt: new Date().toISOString().slice(0, 10)
  };

  await fs.writeFile(OUTPUT_PATH, JSON.stringify(finalPayload, null, 2) + '\n', 'utf8');
  console.log(`Dados atualizados em ${path.relative(ROOT, OUTPUT_PATH)}.`);
  return true;
}

function unavailablePayload(username, reason) {
  return {
    schemaVersion: 1,
    username,
    status: 'unavailable',
    partial: true,
    reason,
    stats: {
      commits: null,
      pullRequests: null,
      issues: null,
      stars: null,
      publicRepos: null,
      followers: null
    },
    languages: [],
    contributions: {
      total: null,
      startDate: null,
      endDate: null,
      longestStreak: { count: 0, start: null, end: null },
      currentStreak: 0,
      weeks: []
    },
    notes: [
      'Configure a variável de ambiente GITHUB_TOKEN para consultar dados reais via API GraphQL do GitHub.'
    ]
  };
}

async function fetchPublicRestFallback(username) {
  // Optional non-authenticated REST check is intentionally avoided unless explicitly desired,
  // keeping GraphQL with GITHUB_TOKEN as the single authoritative source.
  return unavailablePayload(username, 'GITHUB_TOKEN não disponível no ambiente.');
}

async function main() {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const username = config?.profile?.username;
  if (!username) {
    throw new Error('username não definido em profile/config.json');
  }

  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token) {
    console.warn('Aviso: GITHUB_TOKEN não definido. Mantendo renderização segura sem dados simulados.');
    const existing = await readExisting();
    if (existing && existing.status === 'ok' && existing.username === username) {
      console.log('Preservando snapshot anterior válido em profile/data/github.json.');
      return;
    }
    const fallback = await fetchPublicRestFallback(username);
    await writeIfChanged(fallback);
    return;
  }

  let response;
  try {
    response = await fetch(GRAPHQL_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'User-Agent': `${username}-profile-cards`
      },
      body: JSON.stringify({ query: QUERY, variables: { login: username } })
    });
  } catch (error) {
    console.warn(`Aviso: falha de rede ao consultar API GraphQL (${error.message}).`);
    const existing = await readExisting();
    if (existing && existing.status === 'ok' && existing.username === username) {
      console.log('Preservando snapshot anterior válido.');
      return;
    }
    await writeIfChanged(unavailablePayload(username, 'Falha de conexão com a API GraphQL do GitHub.'));
    return;
  }

  if (!response.ok) {
    console.warn(`Aviso: API GraphQL retornou HTTP ${response.status}.`);
    const existing = await readExisting();
    if (existing && existing.status === 'ok' && existing.username === username) {
      console.log('Preservando snapshot anterior válido.');
      return;
    }
    await writeIfChanged(unavailablePayload(username, `API GraphQL retornou HTTP ${response.status}.`));
    return;
  }

  const json = await response.json();
  if (Array.isArray(json.errors) && json.errors.length > 0 && !json.data?.user) {
    const firstMsg = json.errors[0]?.message ?? 'Erro GraphQL desconhecido';
    console.warn(`Aviso: erro GraphQL: ${firstMsg}`);
    const existing = await readExisting();
    if (existing && existing.status === 'ok' && existing.username === username) {
      console.log('Preservando snapshot anterior válido.');
      return;
    }
    await writeIfChanged(unavailablePayload(username, firstMsg));
    return;
  }

  const user = json.data?.user;
  if (!user) {
    await writeIfChanged(unavailablePayload(username, `Usuário ${username} não encontrado na API GraphQL.`));
    return;
  }

  const repos = user.repositories?.nodes ?? [];
  const publicRepos = Number(user.repositories?.totalCount ?? repos.length);
  const stars = repos.reduce((sum, repo) => sum + Number(repo?.stargazerCount ?? 0), 0);
  const collection = user.contributionsCollection ?? {};
  const commits = Number(collection.totalCommitContributions ?? 0) + Number(collection.restrictedContributionsCount ?? 0);
  const pullRequests = Number(user.pullRequests?.totalCount ?? collection.totalPullRequestContributions ?? 0);
  const issues = Number(user.issues?.totalCount ?? collection.totalIssueContributions ?? 0);
  const followers = Number(user.followers?.totalCount ?? 0);

  const calendar = collection.contributionCalendar ?? { totalContributions: 0, weeks: [] };
  const weeks = (calendar.weeks ?? []).map((week) =>
    (week.contributionDays ?? []).map((day) => ({
      date: day.date,
      count: Number(day.contributionCount ?? 0),
      level: LEVEL_MAP[day.contributionLevel] ?? 0
    }))
  );
  const flatDays = weeks.flat();
  const streaks = computeStreaks(flatDays);
  const languages = buildLanguages(repos);

  const notes = [];
  if (user.repositories?.pageInfo?.hasNextPage) {
    notes.push('Estrelas e linguagens contabilizam os 100 repositórios públicos próprios mais recentes.');
  }
  if (Array.isArray(json.errors) && json.errors.length > 0) {
    notes.push('Alguns campos retornaram acesso parcial pela API do GitHub.');
  }

  const payload = {
    schemaVersion: 1,
    username: user.login ?? username,
    status: 'ok',
    partial: notes.length > 0,
    reason: null,
    stats: {
      commits,
      pullRequests,
      issues,
      stars,
      publicRepos,
      followers
    },
    languages,
    contributions: {
      total: Number(calendar.totalContributions ?? 0),
      startDate: flatDays[0]?.date ?? null,
      endDate: flatDays[flatDays.length - 1]?.date ?? null,
      longestStreak: streaks.longest,
      currentStreak: streaks.current,
      weeks
    },
    notes
  };

  await writeIfChanged(payload);
}

main().catch((error) => {
  console.error('Erro ao executar profile/fetch.mjs:', error);
  process.exitCode = 1;
});
