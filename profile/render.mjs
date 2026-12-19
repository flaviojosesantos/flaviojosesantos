import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import subsetFont from 'subset-font';
import {
  siGit,
  siGithub,
  siNumpy,
  siPandas,
  siPostgresql,
  siPython,
  siStreamlit,
  siSupabase
} from 'simple-icons';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_PATH = path.join(__dirname, 'data', 'github.json');
const CARDS_DIR = path.join(__dirname, 'cards');
const README_PATH = path.join(ROOT, 'README.md');

const FONT_400_PATH = path.join(
  ROOT,
  'node_modules',
  '@fontsource',
  'jetbrains-mono',
  'files',
  'jetbrains-mono-latin-400-normal.woff2'
);
const FONT_700_PATH = path.join(
  ROOT,
  'node_modules',
  '@fontsource',
  'jetbrains-mono',
  'files',
  'jetbrains-mono-latin-700-normal.woff2'
);

const SIMPLE_ICONS = {
  python: siPython.path,
  pandas: siPandas.path,
  numpy: siNumpy.path,
  postgresql: siPostgresql.path,
  supabase: siSupabase.path,
  git: siGit.path,
  streamlit: siStreamlit.path,
  github: siGithub.path
};

// Minimalist monochrome 24x24 vector marks for technologies/services not present in simple-icons
const CUSTOM_ICONS = {
  sql: (c) => `
    <ellipse cx="12" cy="5.5" rx="7.5" ry="2.8" fill="none" stroke="${c}" stroke-width="1.8"/>
    <path d="M4.5 5.5v13c0 1.55 3.36 2.8 7.5 2.8s7.5-1.25 7.5-2.8v-13" fill="none" stroke="${c}" stroke-width="1.8"/>
    <path d="M4.5 11.8c0 1.55 3.36 2.8 7.5 2.8s7.5-1.25 7.5-2.8" fill="none" stroke="${c}" stroke-width="1.8"/>
  `,
  aws: (c) => `
    <path d="M7.2 12.2c0-2.6 2-4.6 4.6-4.6 2.1 0 3.9 1.3 4.4 3.2h.7c1.9 0 3.4 1.4 3.4 3.2 0 1.8-1.5 3.2-3.4 3.2H7.6c-2.2 0-3.9-1.6-3.9-3.6 0-1.9 1.5-3.4 3.4-3.5" fill="none" stroke="${c}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M4.8 18.8c4.2 2.4 10.2 2.4 14.4 0" fill="none" stroke="${c}" stroke-width="1.7" stroke-linecap="round"/>
    <path d="M17.3 18l2.1.7-.9 2" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
  `,
  s3: (c) => `
    <path d="M5 7l1.5 12c.1.9 2.6 2 5.5 2s5.4-1.1 5.5-2L19 7" fill="none" stroke="${c}" stroke-width="1.8" stroke-linejoin="round"/>
    <ellipse cx="12" cy="7" rx="7" ry="2.6" fill="none" stroke="${c}" stroke-width="1.8"/>
    <path d="M7.2 13c1.3.9 3 1.4 4.8 1.4s3.5-.5 4.8-1.4" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/>
  `,
  glue: (c) => `
    <rect x="3.5" y="4.5" width="6.5" height="6" rx="1.2" fill="none" stroke="${c}" stroke-width="1.7"/>
    <rect x="14" y="4.5" width="6.5" height="6" rx="1.2" fill="none" stroke="${c}" stroke-width="1.7"/>
    <rect x="8.8" y="13.5" width="6.5" height="6" rx="1.2" fill="none" stroke="${c}" stroke-width="1.7"/>
    <path d="M6.8 10.5v2.2c0 .6.4 1 1 1h1M17.2 10.5v2.2c0 .6-.4 1-1 1h-1M10 7.5h4" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/>
  `,
  athena: (c) => `
    <circle cx="10.5" cy="10.5" r="6" fill="none" stroke="${c}" stroke-width="1.8"/>
    <path d="M15 15l5 5" stroke="${c}" stroke-width="2" stroke-linecap="round"/>
    <path d="M8 12v-2.2M10.5 12V8.2M13 12v-1.6" stroke="${c}" stroke-width="1.7" stroke-linecap="round"/>
  `,
  powerbi: (c) => `
    <rect x="4" y="13" width="3.8" height="7" rx="0.8" fill="${c}" fill-opacity="0.55"/>
    <rect x="10.1" y="9" width="3.8" height="11" rx="0.8" fill="${c}" fill-opacity="0.8"/>
    <rect x="16.2" y="4" width="3.8" height="16" rx="0.8" fill="${c}"/>
  `,
  tableau: (c) => `
    <g stroke="${c}" stroke-linecap="round">
      <path d="M12 3v18M3 12h18" stroke-width="2"/>
      <path d="M6 4.5v4M4 6.5h4M18 4.5v4M16 6.5h4M6 15.5v4M4 17.5h4M18 15.5v4M16 17.5h4" stroke-width="1.6"/>
    </g>
  `,
  quicksight: (c) => `
    <rect x="3.5" y="4" width="17" height="16" rx="3" fill="none" stroke="${c}" stroke-width="1.8"/>
    <path d="M7.5 15l3-3.5 2.6 2.2 3.4-4.7" fill="none" stroke="${c}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="16.5" cy="9" r="1.4" fill="${c}"/>
  `,
  excel: (c) => `
    <rect x="4" y="4" width="16" height="16" rx="2.2" fill="none" stroke="${c}" stroke-width="1.8"/>
    <path d="M12 4v16M12 9.3h8M12 14.7h8" stroke="${c}" stroke-width="1.5"/>
    <path d="M6.4 9.5l3.2 5M9.6 9.5l-3.2 5" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/>
  `,
  linkedin: (c) => `
    <path d="M6.94 8.5v9.56H3.8V8.5h3.14zM5.37 4.2a1.82 1.82 0 1 1 0 3.64 1.82 1.82 0 0 1 0-3.64zM20.2 12.58v5.48h-3.13v-5.11c0-1.28-.46-2.16-1.61-2.16-.88 0-1.4.59-1.63 1.16-.08.2-.11.48-.11.77v5.34h-3.13s.04-8.67 0-9.56h3.13v1.35c.42-.64 1.16-1.56 2.83-1.56 2.06 0 3.65 1.35 3.65 4.29z" fill="${c}"/>
  `,
  email: (c) => `
    <rect x="3" y="5.5" width="18" height="13" rx="2.2" fill="none" stroke="${c}" stroke-width="1.9"/>
    <path d="M4 7l8 6 8-6" fill="none" stroke="${c}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
  `
};

// 5x7 pixel bitmap font for header short name
const FONT_5X7 = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000']
};

function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function deterministicHash(input, len = 7) {
  return crypto.createHash('sha1').update(String(input)).digest('hex').slice(0, len);
}

function pseudoRandom(seed) {
  return parseInt(deterministicHash(seed, 6), 16) / 0xffffff;
}

function wrapText(text, maxChars) {
  const words = String(text ?? '').split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function formatDatePtBr(iso) {
  if (!iso || typeof iso !== 'string') return '—';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function renderIcon(key, color, size = 24, x = 0, y = 0) {
  const scale = size / 24;
  if (SIMPLE_ICONS[key]) {
    return `<g transform="translate(${x}, ${y}) scale(${scale.toFixed(4)})"><path d="${SIMPLE_ICONS[key]}" fill="${color}"/></g>`;
  }
  if (CUSTOM_ICONS[key]) {
    return `<g transform="translate(${x}, ${y}) scale(${scale.toFixed(4)})">${CUSTOM_ICONS[key](color)}</g>`;
  }
  return `<rect x="${x + 4}" y="${y + 4}" width="${size - 8}" height="${size - 8}" rx="3" fill="${color}"/>`;
}

async function buildFontFaceCss(font400Buf, font700Buf, usedText) {
  const uniqueChars = [...new Set(String(usedText) + ' ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,:;!?()-—–_/@#$%&+=×·→✓|')].join('');
  const [sub400, sub700] = await Promise.all([
    subsetFont(font400Buf, uniqueChars, { targetFormat: 'woff2' }),
    subsetFont(font700Buf, uniqueChars, { targetFormat: 'woff2' })
  ]);
  const b64_400 = Buffer.from(sub400).toString('base64');
  const b64_700 = Buffer.from(sub700).toString('base64');
  return `
    @font-face {
      font-family: 'JetBrains Mono';
      font-style: normal;
      font-weight: 400;
      font-display: block;
      src: url('data:font/woff2;base64,${b64_400}') format('woff2');
    }
    @font-face {
      font-family: 'JetBrains Mono';
      font-style: normal;
      font-weight: 700;
      font-display: block;
      src: url('data:font/woff2;base64,${b64_700}') format('woff2');
    }
  `;
}

function wrapSvg({ width, height, title, desc, fontCss, defs = '', extraStyles = '', body, bg }) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(title)}">
  <title>${escapeXml(title)}</title>
  <desc>${escapeXml(desc)}</desc>
  ${defs ? `<defs>${defs}</defs>` : ''}
  <style>
    ${fontCss}
    text {
      font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    }
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation: none !important;
        transition: none !important;
      }
      .anim-static-show {
        opacity: 1 !important;
        transform: none !important;
        stroke-dashoffset: 0 !important;
      }
    }
    ${extraStyles}
  </style>
  ${bg ? `<rect x="0" y="0" width="${width}" height="${height}" rx="12" fill="${bg}"/>` : ''}
  ${body}
</svg>
`;
}

function cardFrame(width, height, theme, options = {}) {
  const { dashed = false, fill = theme.cardBg, stroke = theme.border, rx = 12 } = options;
  const dashAttr = dashed ? ' stroke-dasharray="6 5"' : '';
  return `<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="1"${dashAttr}/>`;
}

function sectionHeader(x, y, width, title, subtitle, theme, options = {}) {
  const { accent = theme.accent, hollowSquare = false, badge = null } = options;
  const sq = hollowSquare
    ? `<rect x="${x}" y="${y - 11}" width="11" height="11" rx="2" fill="none" stroke="${accent}" stroke-width="1.8"/>`
    : `<rect x="${x}" y="${y - 11}" width="11" height="11" rx="2" fill="${accent}"/>`;

  let rightEl = '';
  if (badge) {
    const bw = Math.max(88, badge.text.length * 7.2 + 22);
    const bx = x + width - bw;
    rightEl = `
      <rect x="${bx}" y="${y - 18}" width="${bw}" height="22" rx="6" fill="${badge.bg}" stroke="${badge.border}" stroke-width="1"${badge.dashed ? ' stroke-dasharray="4 3"' : ''}/>
      <text x="${bx + bw / 2}" y="${y - 3}" text-anchor="middle" font-size="10.5" font-weight="700" fill="${badge.color}">${escapeXml(badge.text)}</text>
    `;
  } else if (subtitle) {
    rightEl = `<text x="${x + width}" y="${y - 2}" text-anchor="end" font-size="11.5" fill="${theme.muted}">${escapeXml(subtitle)}</text>`;
  }

  return `
    ${sq}
    <text x="${x + 20}" y="${y - 1}" font-size="14" font-weight="700" fill="${theme.text}">${escapeXml(title)}</text>
    ${rightEl}
    <line x1="${x}" y1="${y + 15}" x2="${x + width}" y2="${y + 15}" stroke="${theme.border}" stroke-width="1"/>
  `;
}

// 40x40 portrait matrix using 7 shades (avatarLevels[0..6])
async function buildAvatarMatrix(config, themeMode, theme) {
  const size = 40;
  const shades = theme.avatarLevels && theme.avatarLevels.length === 7
    ? theme.avatarLevels
    : [theme.levels[0], theme.levels[1], theme.levels[1], theme.levels[2], theme.levels[3], theme.levels[3], theme.levels[4]];

  const avatarFullPath = path.join(ROOT, config.profile.avatarPath || 'profile/avatar.jpg');
  let hasAvatar = false;
  try {
    await fs.access(avatarFullPath);
    hasAvatar = true;
  } catch {
    hasAvatar = false;
  }

  if (hasAvatar) {
    const raw = await sharp(avatarFullPath)
      .resize(size, size, { fit: 'cover', position: 'center' })
      .grayscale()
      .normalize()
      .raw()
      .toBuffer();

    const matrix = [];
    for (let r = 0; r < size; r += 1) {
      const row = [];
      for (let c = 0; c < size; c += 1) {
        const lum = raw[r * size + c] / 255;
        // Flip luminance between light and dark mode so plain bright background maps to level 0
        const mapped = themeMode === 'dark' ? 1 - lum : 1 - lum;
        // For dark mode we want the face lit brightly (levels 3-6) and light background empty (0)
        // Use inverse mapping so bright skin/hair features read clearly on both modes
        let level = 0;
        if (lum > 0.88) {
          // Plain light background -> empty square
          level = 0;
        } else {
          const intensity = 1 - lum / 0.88; // 0..1 (darker features = higher intensity)
          level = Math.max(1, Math.min(6, Math.round(intensity * 6)));
          if (themeMode === 'dark') {
            // In dark mode, brighter accent shades stand out; map midtones cleanly
            level = Math.max(1, Math.min(6, Math.round(1 + (1 - intensity) * 5)));
          }
        }
        void mapped;
        row.push(level);
      }
      matrix.push(row);
    }
    return { matrix, shades, isFallback: false };
  }

  // Fallback: crisp 40x40 geometric mosaic featuring initials "FJ" in 7 teal shades
  const initials = (config.profile.initials || 'FJ').toUpperCase().slice(0, 2);
  const matrix = Array.from({ length: size }, (_, r) =>
    Array.from({ length: size }, (_, c) => {
      const borderDist = Math.min(r, c, size - 1 - r, size - 1 - c);
      if (borderDist === 0) return 1;
      const n = pseudoRandom(`fj-bg:${r}:${c}`);
      if ((r + c) % 7 === 0 && n < 0.25) return 2;
      if (n < 0.12) return 1;
      return 0;
    })
  );

  const scaleX = 2;
  const scaleY = 3;
  const gap = 3;
  const glyphW = 5 * scaleX;
  const glyphH = 7 * scaleY;
  const totalW = initials.length * glyphW + (initials.length - 1) * gap;
  const startX = Math.floor((size - totalW) / 2);
  const startY = Math.floor((size - glyphH) / 2);

  for (let i = 0; i < initials.length; i += 1) {
    const glyph = FONT_5X7[initials[i]] || FONT_5X7.F;
    const gx = startX + i * (glyphW + gap);
    for (let gr = 0; gr < glyph.length; gr += 1) {
      for (let gc = 0; gc < glyph[gr].length; gc += 1) {
        if (glyph[gr][gc] !== '1') continue;
        for (let dy = 0; dy < scaleY; dy += 1) {
          for (let dx = 0; dx < scaleX; dx += 1) {
            const rr = startY + gr * scaleY + dy;
            const cc = gx + gc * scaleX + dx;
            if (rr >= 0 && rr < size && cc >= 0 && cc < size) {
              // Subtle vertical tonal ramp across 7 shades (levels 4..6)
              const t = gr / 6;
              matrix[rr][cc] = t < 0.34 ? 6 : t < 0.72 ? 5 : 4;
            }
          }
        }
      }
    }
  }

  return { matrix, shades, isFallback: true };
}

async function renderHeaderCard(config, themeMode, theme, font400Buf, font700Buf) {
  const width = 1280;
  const height = 420;
  const cycle = config.animation?.cycleSeconds ?? 12;

  const { matrix, shades, isFallback } = await buildAvatarMatrix(config, themeMode, theme);
  const cell = 7.2;
  const gap = 1.3;
  const gridPx = 40 * cell + 39 * gap;
  const gridX = 46;
  const gridY = Math.round((height - gridPx) / 2);

  const avatarSquares = [];
  for (let r = 0; r < 40; r += 1) {
    for (let c = 0; c < 40; c += 1) {
      const level = matrix[r][c];
      const x = (gridX + c * (cell + gap)).toFixed(1);
      const y = (gridY + r * (cell + gap)).toFixed(1);
      const fill = shades[level];
      const bucket = (r + c) % 10;
      const cls = level > 0 ? ` class="av-sq av-${bucket}"` : '';
      avatarSquares.push(`<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="1.4" fill="${fill}"${cls}/>`);
    }
  }

  // Right side: full background contribution graph grid morphing into "FLAVIO" left-to-right + light sweep
  const name = (config.profile.shortName || 'FLAVIO').toUpperCase();
  const pxSize = 12.2;
  const pxGap = 2.4;
  const pitch = pxSize + pxGap;
  const nameStartX = 434;
  const nameStartY = 82;

  // Compute letter mask across 40+ columns x 7 rows
  const letterCols = [];
  for (let i = 0; i < name.length; i += 1) {
    const glyph = FONT_5X7[name[i]] || FONT_5X7[' '];
    for (let c = 0; c < 5; c += 1) {
      letterCols.push(glyph.map((row) => row[c] === '1'));
    }
    if (i < name.length - 1) {
      letterCols.push([false, false, false, false, false, false, false]);
    }
  }
  const totalNameCols = letterCols.length;
  const nameOffsetCol = 0;

  const noiseSquares = [];
  const litSquares = [];
  const litRules = [];
  const noiseRules = [];

  for (let c = 0; c < totalNameCols; c += 1) {
    const pColStart = 6 + (c / totalNameCols) * 18; // 6% -> 24%
    const pSweepStart = 42 + (c / totalNameCols) * 16; // 42% -> 58%
    litRules.push(`
      .nc-${c} { animation-name: nc${c}; }
      @keyframes nc${c} {
        0%, ${Math.max(1, pColStart - 2).toFixed(1)}% { opacity: 0.14; filter: brightness(0.85); }
        ${(pColStart + 3).toFixed(1)}%, ${pSweepStart.toFixed(1)}% { opacity: 1; filter: brightness(1); }
        ${(pSweepStart + 3).toFixed(1)}% { opacity: 1; filter: brightness(1.38); }
        ${(pSweepStart + 8).toFixed(1)}%, 86% { opacity: 1; filter: brightness(1); }
        94%, 100% { opacity: 0.14; filter: brightness(0.85); }
      }
    `);

    const nBucket = c % 6;
    if (c === nBucket) {
      const nStart = 1 + nBucket * 0.8;
      const noiseRest = themeMode === 'light' ? '0.12' : '0.20';
      noiseRules.push(`
        .bg-g${nBucket} { animation-name: bgg${nBucket}; }
        @keyframes bgg${nBucket} {
          0%, 4% { opacity: ${themeMode === 'light' ? '0.55' : '0.88'}; }
          ${(nStart + 18).toFixed(1)}%, 86% { opacity: ${noiseRest}; }
          93%, 100% { opacity: ${themeMode === 'light' ? '0.55' : '0.88'}; }
        }
      `);
    }

    for (let r = 0; r < 7; r += 1) {
      const x = (nameStartX + c * pitch).toFixed(1);
      const y = (nameStartY + r * pitch).toFixed(1);
      const isLetter = c >= nameOffsetCol && c - nameOffsetCol < letterCols.length && letterCols[c - nameOffsetCol][r];

      // Subtle random contribution graph square underneath every cell
      const rnd = pseudoRandom(`name-bg:${c}:${r}`);
      const nLvl = rnd > 0.72 ? 3 : rnd > 0.44 ? 2 : rnd > 0.18 ? 1 : 0;
      noiseSquares.push(
        `<rect x="${x}" y="${y}" width="${pxSize}" height="${pxSize}" rx="2.2" fill="${theme.levels[nLvl]}" class="noise-px bg-g${nBucket}"/>`
      );

      if (isLetter) {
        const fill = r <= 1 ? theme.accentSecondary : r <= 4 ? theme.accent : theme.levels[3];
        litSquares.push(
          `<rect x="${x}" y="${y}" width="${pxSize}" height="${pxSize}" rx="2.2" fill="${fill}" class="name-px nc-${c} anim-static-show"/>`
        );
      }
    }
  }

  const avBucketRules = Array.from({ length: 10 }, (_, b) => {
    const start = b * 1.6;
    return `
      .av-${b} { animation-name: avb${b}; }
      @keyframes avb${b} {
        0%, ${start.toFixed(1)}% { opacity: 0.18; }
        ${(start + 7).toFixed(1)}%, 87% { opacity: 1; }
        95%, 100% { opacity: 0.18; }
      }
    `;
  }).join('\n');

  const bioLines = wrapText(config.profile.bio, 64);
  const bioSvg = bioLines
    .map((line, idx) => `<text x="434" y="${302 + idx * 24}" font-size="14" fill="${theme.text}">${escapeXml(line)}</text>`)
    .join('\n');

  const usedText = [
    config.profile.username,
    config.profile.fullName,
    config.profile.title,
    config.profile.location,
    config.profile.bio,
    isFallback ? 'avatar temporário iniciais FJ' : 'portrait 40×40 · 7 tons'
  ].join(' ');
  const fontCss = await buildFontFaceCss(font400Buf, font700Buf, usedText);

  const extraStyles = `
    .av-sq {
      opacity: 1;
      animation-duration: ${cycle}s;
      animation-timing-function: ease-out;
      animation-iteration-count: infinite;
    }
    ${avBucketRules}
    .noise-px {
      opacity: ${themeMode === 'light' ? '0.12' : '0.20'};
      animation-duration: ${cycle}s;
      animation-timing-function: ease-in-out;
      animation-iteration-count: infinite;
    }
    ${noiseRules.join('\n')}
    .name-px {
      opacity: 1;
      animation-duration: ${cycle}s;
      animation-timing-function: ease-out;
      animation-iteration-count: infinite;
    }
    ${litRules.join('\n')}
    .status-dot { animation: dotBlink ${cycle}s ease-in-out infinite; }
    @keyframes dotBlink {
      0%, 44%, 56%, 100% { opacity: 1; }
      50% { opacity: 0.25; }
    }
  `;

  const body = `
    ${cardFrame(width, height, theme)}
    <rect x="46" y="0.5" width="1188" height="3" rx="1.5" fill="${theme.accent}" opacity="0.88"/>
    <rect x="${gridX - 10}" y="${gridY - 10}" width="${(gridPx + 20).toFixed(1)}" height="${(gridPx + 20).toFixed(1)}" rx="10" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
    <g aria-label="Matriz de avatar 40 por 40 em 7 tons">${avatarSquares.join('')}</g>

    <rect x="434" y="42" width="10" height="10" rx="2" fill="${theme.accent}" class="status-dot"/>
    <text x="452" y="51" font-size="12" fill="${theme.muted}">${escapeXml(config.profile.username)} · ${isFallback ? 'avatar temporário: iniciais ' + escapeXml(config.profile.initials) : 'portrait 40×40 · 7 tons'}</text>

    <g aria-label="Grafo aleatório">${noiseSquares.join('')}</g>
    <g aria-label="${escapeXml(name)}">${litSquares.join('')}</g>

    <text x="434" y="216" font-size="14" font-weight="700" fill="${theme.text}">${escapeXml(config.profile.fullName)}</text>
    <text x="434" y="242" font-size="14.5" font-weight="700" fill="${theme.accent}">${escapeXml(config.profile.title)}</text>

    <g transform="translate(434, 258)">
      <path d="M6.5 1.2a4.6 4.6 0 0 0-4.6 4.6c0 3.3 4.6 8 4.6 8s4.6-4.7 4.6-8a4.6 4.6 0 0 0-4.6-4.6zm0 6.2a1.6 1.6 0 1 1 0-3.2 1.6 1.6 0 0 1 0 3.2z" fill="${theme.muted}"/>
      <text x="19" y="11" font-size="12.5" fill="${theme.muted}">${escapeXml(config.profile.location)}</text>
    </g>

    ${bioSvg}

    <line x1="434" y1="364" x2="1232" y2="364" stroke="${theme.border}" stroke-width="1"/>
    <g transform="translate(434, 379)">
      <rect x="0" y="1" width="9" height="9" rx="1.5" fill="${theme.levels[1]}"/>
      <rect x="13" y="1" width="9" height="9" rx="1.5" fill="${theme.levels[2]}"/>
      <rect x="26" y="1" width="9" height="9" rx="1.5" fill="${theme.levels[3]}"/>
      <rect x="39" y="1" width="9" height="9" rx="1.5" fill="${theme.levels[4]}"/>
      <text x="60" y="9.5" font-size="11" fill="${theme.muted}">ANÁLISE DE DADOS · BUSINESS INTELLIGENCE · GOVERNANÇA · CLOUD AWS</text>
    </g>
  `;

  return wrapSvg({
    width,
    height,
    title: `${config.profile.fullName} — ${config.profile.title}`,
    desc: `${config.profile.bio} Localização: ${config.profile.location}.`,
    fontCss,
    extraStyles,
    body
  });
}

async function renderAboutCard(config, theme, font400Buf, font700Buf) {
  const width = 1280;
  const entries = config.about.entries;
  const rowH = 54;
  const startY = 92;
  const height = startY + entries.length * rowH + 62;
  const cycle = config.animation?.cycleSeconds ?? 12;

  const lines = [];
  const usedParts = [config.about.title, config.about.subtitle, config.about.branch, config.about.disclaimer];

  const lastY = startY + (entries.length - 1) * rowH;
  const trunkLen = lastY - startY;
  lines.push(
    `<line x1="58" y1="${startY}" x2="58" y2="${lastY}" stroke="${theme.border}" stroke-width="2.5" stroke-dasharray="${trunkLen}" stroke-dashoffset="0" class="branch-trunk anim-static-show"/>`
  );
  lines.push(
    `<line x1="58" y1="${startY}" x2="58" y2="${lastY}" stroke="${theme.accent}" stroke-width="2.5" stroke-dasharray="${trunkLen}" stroke-dashoffset="0" opacity="0.65" class="branch-trunk anim-static-show"/>`
  );

  const rowRules = [];
  entries.forEach((entry, idx) => {
    const y = startY + idx * rowH;
    const hash = deterministicHash(`${entry.type}: ${entry.message}`, 7);
    const nodeColor = theme.graphColors[idx % theme.graphColors.length];
    usedParts.push(hash, `${entry.type}: ${entry.message}`);

    const headBadge = entry.isHead
      ? `
        <rect x="158" y="${y - 12}" width="114" height="22" rx="5" fill="${theme.accent}" fill-opacity="0.16" stroke="${theme.accent}" stroke-width="1"/>
        <text x="215" y="${y + 3}" text-anchor="middle" font-size="10.5" font-weight="700" fill="${theme.accent}">(${escapeXml(config.about.branch)})</text>
      `
      : '';
    const msgX = entry.isHead ? 286 : 162;
    const nodeEl = entry.isHead
      ? `<rect x="51" y="${y - 7}" width="14" height="14" rx="3" fill="${nodeColor}" stroke="${theme.cardBg}" stroke-width="2"/>`
      : `<rect x="52" y="${y - 6}" width="12" height="12" rx="2.5" fill="${theme.cardBg}" stroke="${nodeColor}" stroke-width="2.2"/>`;

    const pStart = 4 + idx * 6.5;
    rowRules.push(`
      .cr-${idx} { animation-name: crIn${idx}; }
      @keyframes crIn${idx} {
        0%, ${pStart.toFixed(1)}% { opacity: 0; transform: translateX(-10px); }
        ${(pStart + 6).toFixed(1)}%, 86% { opacity: 1; transform: translateX(0); }
        94%, 100% { opacity: 0; transform: translateX(-6px); }
      }
    `);

    lines.push(`
      <g class="commit-row cr-${idx} anim-static-show">
        <line x1="58" y1="${y}" x2="78" y2="${y}" stroke="${theme.border}" stroke-width="1.5"/>
        ${nodeEl}
        <text x="86" y="${y + 4}" font-size="13" font-weight="700" fill="${theme.accent}">${hash}</text>
        ${headBadge}
        <text x="${msgX}" y="${y + 4}" font-size="13" fill="${theme.text}">
          <tspan font-weight="700" fill="${nodeColor}">${escapeXml(entry.type)}:</tspan>
          <tspan fill="${theme.text}"> ${escapeXml(entry.message)}</tspan>
        </text>
      </g>
    `);
  });

  const footnoteY = height - 22;
  const extraStyles = `
    .branch-trunk {
      animation: drawTrunk ${cycle}s ease-in-out infinite;
    }
    @keyframes drawTrunk {
      0%, 4% { stroke-dashoffset: ${trunkLen}; }
      28%, 86% { stroke-dashoffset: 0; }
      94%, 100% { stroke-dashoffset: ${trunkLen}; }
    }
    .commit-row {
      opacity: 1;
      transform: none;
      animation-duration: ${cycle}s;
      animation-timing-function: ease-out;
      animation-iteration-count: infinite;
    }
    ${rowRules.join('\n')}
  `;

  const fontCss = await buildFontFaceCss(font400Buf, font700Buf, usedParts.join(' '));
  const body = `
    ${cardFrame(width, height, theme)}
    ${sectionHeader(32, 40, width - 64, config.about.title, config.about.subtitle, theme)}
    ${lines.join('\n')}
    <line x1="32" y1="${footnoteY - 24}" x2="${width - 32}" y2="${footnoteY - 24}" stroke="${theme.border}" stroke-width="1" stroke-dasharray="4 4"/>
    <rect x="32" y="${footnoteY - 10}" width="10" height="10" rx="2" fill="none" stroke="${theme.muted}" stroke-width="1.4"/>
    <text x="50" y="${footnoteY - 1}" font-size="11.2" fill="${theme.muted}">${escapeXml(config.about.disclaimer)}</text>
  `;

  return wrapSvg({
    width,
    height,
    title: 'Sobre mim — trajetória em formato git log',
    desc: entries.map((e) => `${e.type}: ${e.message}`).join(' '),
    fontCss,
    extraStyles,
    body
  });
}

async function renderExperienceCard(config, theme, font400Buf, font700Buf) {
  const width = 1280;
  const height = 296;
  const item = config.experience.items[0];
  const cycle = config.animation?.cycleSeconds ?? 12;

  const col1 = item.activities.slice(0, 3);
  const col2 = item.activities.slice(3, 6);
  const bulletRules = [];

  const renderBullets = (list, xStart, startIdx) =>
    list
      .map((text, i) => {
        const idx = startIdx + i;
        const y = 188 + i * 31;
        const pStart = 6 + idx * 3;
        bulletRules.push(`
          .eb-${idx} { animation-name: ebIn${idx}; }
          @keyframes ebIn${idx} {
            0%, ${pStart.toFixed(1)}% { opacity: 0; transform: translateY(6px); }
            ${(pStart + 6).toFixed(1)}%, 86% { opacity: 1; transform: translateY(0); }
            94%, 100% { opacity: 0; transform: translateY(4px); }
          }
        `);
        return `
          <g class="exp-bullet eb-${idx} anim-static-show">
            <rect x="${xStart}" y="${y - 9}" width="8" height="8" rx="1.6" fill="${theme.accent}"/>
            <text x="${xStart + 18}" y="${y}" font-size="13" fill="${theme.text}">${escapeXml(text)}</text>
          </g>
        `;
      })
      .join('\n');

  const usedText = [
    config.experience.title,
    item.company,
    item.role,
    item.period,
    ...item.activities,
    'PRINCIPAIS ATIVIDADES'
  ].join(' ');
  const fontCss = await buildFontFaceCss(font400Buf, font700Buf, usedText);

  const extraStyles = `
    .exp-bullet {
      opacity: 1;
      transform: none;
      animation-duration: ${cycle}s;
      animation-timing-function: ease-out;
      animation-iteration-count: infinite;
    }
    ${bulletRules.join('\n')}
  `;

  const body = `
    ${cardFrame(width, height, theme)}
    ${sectionHeader(32, 40, width - 64, config.experience.title, null, theme, {
      badge: {
        text: item.period,
        bg: `${theme.accent}20`,
        border: theme.accent,
        color: theme.accent
      }
    })}

    <g transform="translate(32, 78)">
      <rect x="0" y="2" width="6" height="12" rx="1.5" fill="${theme.levels[4]}"/>
      <rect x="0" y="18" width="6" height="12" rx="1.5" fill="${theme.levels[3]}"/>
      <rect x="0" y="34" width="6" height="12" rx="1.5" fill="${theme.levels[2]}"/>
      <text x="22" y="19" font-size="18" font-weight="700" fill="${theme.text}">${escapeXml(item.company)}</text>
      <text x="22" y="42" font-size="14" font-weight="700" fill="${theme.accent}">${escapeXml(item.role)}</text>
    </g>

    <text x="32" y="158" font-size="11" font-weight="700" fill="${theme.muted}" letter-spacing="0.8">PRINCIPAIS ATIVIDADES</text>
    ${renderBullets(col1, 32, 0)}
    ${renderBullets(col2, 652, 3)}
  `;

  return wrapSvg({
    width,
    height,
    title: `Experiência profissional — ${item.company}`,
    desc: `${item.role} (${item.period}): ${item.activities.join(' ')}`,
    fontCss,
    extraStyles,
    body
  });
}

async function renderStackCard(config, theme, font400Buf, font700Buf) {
  const width = 1280;
  const height = 376;
  const cycle = config.animation?.cycleSeconds ?? 12;

  const padX = 32;
  const innerW = width - padX * 2;
  const tileGap = 12;
  const tileW = Math.floor((innerW - tileGap * 7) / 8);
  const tileH = 92;

  const parts = [];
  const flipRules = [];
  const usedParts = [config.stack.title, config.stack.subtitle];
  let animIndex = 0;

  config.stack.rows.forEach((groups, rowIdx) => {
    const groupLabelY = rowIdx === 0 ? 86 : 230;
    const tileY = groupLabelY + 12;
    let colIdx = 0;

    groups.forEach((group) => {
      const startX = padX + colIdx * (tileW + tileGap);
      const groupW = group.items.length * tileW + (group.items.length - 1) * tileGap;
      usedParts.push(group.label);

      parts.push(`
        <text x="${startX}" y="${groupLabelY}" font-size="11" font-weight="700" fill="${theme.muted}">${escapeXml(group.label.toUpperCase())}</text>
        <line x1="${startX}" y1="${groupLabelY + 5}" x2="${startX + groupW}" y2="${groupLabelY + 5}" stroke="${theme.border}" stroke-width="1"/>
      `);

      group.items.forEach((tool) => {
        const tx = padX + colIdx * (tileW + tileGap);
        usedParts.push(tool.name);
        const nameLines = tool.name.length > 14 ? wrapText(tool.name, 13) : [tool.name];
        const textBlock =
          nameLines.length === 1
            ? `<text x="${tx + tileW / 2}" y="${tileY + 69}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${theme.text}">${escapeXml(nameLines[0])}</text>`
            : `<text x="${tx + tileW / 2}" y="${tileY + 64}" text-anchor="middle" font-size="10.8" font-weight="700" fill="${theme.text}">${escapeXml(nameLines[0])}</text>
               <text x="${tx + tileW / 2}" y="${tileY + 78}" text-anchor="middle" font-size="10.8" font-weight="700" fill="${theme.text}">${escapeXml(nameLines.slice(1).join(' '))}</text>`;

        const pStart = 2 + animIndex * 1.4;
        flipRules.push(`
          .st-${animIndex} { animation-name: flipTile${animIndex}; }
          @keyframes flipTile${animIndex} {
            0%, ${pStart.toFixed(1)}% { opacity: 0; transform: scaleX(0); }
            ${(pStart + 3.2).toFixed(1)}% { opacity: 1; transform: scaleX(1.04); }
            ${(pStart + 5.2).toFixed(1)}%, 86% { opacity: 1; transform: scaleX(1); }
            93%, 100% { opacity: 0; transform: scaleX(0); }
          }
        `);

        parts.push(`
          <g class="stack-tile st-${animIndex} anim-static-show">
            <rect x="${tx}" y="${tileY}" width="${tileW}" height="${tileH}" rx="8" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
            <rect x="${tx + 12}" y="${tileY}" width="${tileW - 24}" height="2.5" rx="1.2" fill="${theme.accent}" opacity="0.55"/>
            ${renderIcon(tool.fallbackIcon, theme.accent, 26, tx + tileW / 2 - 13, tileY + 18)}
            ${textBlock}
          </g>
        `);
        colIdx += 1;
        animIndex += 1;
      });
    });
  });

  const extraStyles = `
    .stack-tile {
      opacity: 1;
      transform: none;
      transform-box: fill-box;
      transform-origin: center;
      animation-duration: ${cycle}s;
      animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
      animation-iteration-count: infinite;
    }
    ${flipRules.join('\n')}
  `;

  const fontCss = await buildFontFaceCss(font400Buf, font700Buf, usedParts.join(' '));
  const body = `
    ${cardFrame(width, height, theme)}
    ${sectionHeader(padX, 40, innerW, config.stack.title, config.stack.subtitle, theme)}
    ${parts.join('\n')}
    <text x="${padX}" y="${height - 16}" font-size="10.8" fill="${theme.muted}">16 ferramentas organizadas por domínio — sem percentuais fictícios de domínio.</text>
  `;

  return wrapSvg({
    width,
    height,
    title: 'Stack tecnológica',
    desc: '16 tecnologias: Python, SQL, Pandas, NumPy, AWS, Amazon S3, AWS Glue, Amazon Athena, Power BI, Tableau, Amazon QuickSight, Microsoft Excel, PostgreSQL, Supabase, Git e Streamlit.',
    fontCss,
    extraStyles,
    body
  });
}

async function renderSkillsCard(config, theme, font400Buf, font700Buf) {
  const width = 628;
  const height = 312;
  const cycle = config.animation?.cycleSeconds ?? 12;

  const items = config.skills.items;
  const colW = 272;
  const rows = [];
  const rules = [];
  items.forEach((skill, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 32 + col * (colW + 20);
    const y = 84 + row * 48;
    const lines = skill.length > 26 ? wrapText(skill, 24) : [skill];
    const label =
      lines.length === 1
        ? `<text x="${x + 30}" y="${y + 23}" font-size="12" font-weight="700" fill="${theme.text}">${escapeXml(lines[0])}</text>`
        : `<text x="${x + 30}" y="${y + 17}" font-size="11.2" font-weight="700" fill="${theme.text}">${escapeXml(lines[0])}</text>
           <text x="${x + 30}" y="${y + 30}" font-size="11.2" font-weight="700" fill="${theme.text}">${escapeXml(lines.slice(1).join(' '))}</text>`;

    const pStart = 3 + i * 2.2;
    rules.push(`
      .sk-${i} { animation-name: skBuild${i}; }
      @keyframes skBuild${i} {
        0%, ${pStart.toFixed(1)}% { opacity: 0; transform: scale(0.94); }
        ${(pStart + 5).toFixed(1)}%, 86% { opacity: 1; transform: scale(1); }
        94%, 100% { opacity: 0; transform: scale(0.94); }
      }
    `);

    rows.push(`
      <g class="skill-item sk-${i} anim-static-show">
        <rect x="${x}" y="${y}" width="${colW}" height="38" rx="7" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
        <rect x="${x + 12}" y="${y + 14}" width="10" height="10" rx="2" fill="${theme.accent}"/>
        ${label}
      </g>
    `);
  });

  const extraStyles = `
    .skill-item {
      opacity: 1;
      transform: none;
      transform-box: fill-box;
      transform-origin: center;
      animation-duration: ${cycle}s;
      animation-timing-function: ease-out;
      animation-iteration-count: infinite;
    }
    ${rules.join('\n')}
  `;

  const fontCss = await buildFontFaceCss(
    font400Buf,
    font700Buf,
    [config.skills.title, config.skills.subtitle, ...items, 'Competências aplicadas em análise, BI e governança.'].join(' ')
  );

  const body = `
    ${cardFrame(width, height, theme)}
    ${sectionHeader(32, 40, width - 64, config.skills.title, config.skills.subtitle, theme)}
    ${rows.join('\n')}
    <text x="32" y="${height - 18}" font-size="10.5" fill="${theme.muted}">■ Competências aplicadas em análise, BI e governança.</text>
  `;

  return wrapSvg({
    width,
    height,
    title: 'Competências profissionais',
    desc: items.join(', '),
    fontCss,
    extraStyles,
    body
  });
}

async function renderLearningCard(config, theme, font400Buf, font700Buf) {
  const width = 628;
  const height = 312;
  const cycle = config.animation?.cycleSeconds ?? 12;

  const items = config.learning.items;
  const colW = 272;
  const rows = [];
  const rules = [];
  items.forEach((item, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 32 + col * (colW + 20);
    const y = 84 + row * 48;
    const lines = item.length > 26 ? wrapText(item, 24) : [item];
    const label =
      lines.length === 1
        ? `<text x="${x + 30}" y="${y + 23}" font-size="12" fill="${theme.text}">${escapeXml(lines[0])}</text>`
        : `<text x="${x + 30}" y="${y + 17}" font-size="11.2" fill="${theme.text}">${escapeXml(lines[0])}</text>
           <text x="${x + 30}" y="${y + 30}" font-size="11.2" fill="${theme.text}">${escapeXml(lines.slice(1).join(' '))}</text>`;

    const pStart = 5 + i * 2.4;
    rules.push(`
      .ln-${i} { animation-name: lnBuild${i}; }
      @keyframes lnBuild${i} {
        0%, ${pStart.toFixed(1)}% { opacity: 0; transform: scale(0.94); }
        ${(pStart + 5).toFixed(1)}%, 86% { opacity: 1; transform: scale(1); }
        94%, 100% { opacity: 0; transform: scale(0.94); }
      }
    `);

    rows.push(`
      <g class="learn-item ln-${i} anim-static-show">
        <rect x="${x}" y="${y}" width="${colW}" height="38" rx="7" fill="${theme.cardBg}" stroke="${theme.learningBorder}" stroke-width="1" stroke-dasharray="4 3"/>
        <rect x="${x + 12}" y="${y + 14}" width="10" height="10" rx="2" fill="none" stroke="${theme.learningAccent}" stroke-width="1.8"/>
        ${label}
      </g>
    `);
  });

  const extraStyles = `
    .learn-item {
      opacity: 1;
      transform: none;
      transform-box: fill-box;
      transform-origin: center;
      animation-duration: ${cycle}s;
      animation-timing-function: ease-out;
      animation-iteration-count: infinite;
    }
    ${rules.join('\n')}
  `;

  const fontCss = await buildFontFaceCss(
    font400Buf,
    font700Buf,
    [config.learning.title, 'EM DESENVOLVIMENTO', ...items, 'Tópicos em estudo ativo para transição à Engenharia de Dados.'].join(' ')
  );

  const body = `
    ${cardFrame(width, height, theme, { dashed: true, fill: theme.learningBg, stroke: theme.learningBorder })}
    ${sectionHeader(32, 40, width - 64, config.learning.title, null, theme, {
      accent: theme.learningAccent,
      hollowSquare: true,
      badge: {
        text: 'EM DESENVOLVIMENTO',
        bg: theme.cardBg,
        border: theme.learningBorder,
        color: theme.learningAccent,
        dashed: true
      }
    })}
    ${rows.join('\n')}
    <text x="32" y="${height - 18}" font-size="10.5" fill="${theme.muted}">□ Tópicos em estudo ativo para transição à Engenharia de Dados.</text>
  `;

  return wrapSvg({
    width,
    height,
    title: 'Em aprendizado — conhecimentos em desenvolvimento',
    desc: items.join(', '),
    fontCss,
    extraStyles,
    body
  });
}

async function renderEducationCard(config, theme, font400Buf, font700Buf) {
  const width = 1280;
  const height = 192;
  const cycle = config.animation?.cycleSeconds ?? 12;
  const { degree, certification } = config.education;

  const usedText = [
    config.education.title,
    'Formação acadêmica e credencial cloud',
    degree.label,
    degree.name,
    degree.institution,
    certification.label,
    certification.name,
    certification.issuer
  ].join(' ');
  const fontCss = await buildFontFaceCss(font400Buf, font700Buf, usedText);

  const extraStyles = `
    .edu-left { animation: eduLeft ${cycle}s ease-out infinite; }
    .edu-right { animation: eduRight ${cycle}s ease-out infinite; }
    @keyframes eduLeft {
      0%, 4% { opacity: 0; transform: translateX(-8px); }
      14%, 86% { opacity: 1; transform: translateX(0); }
      94%, 100% { opacity: 0; transform: translateX(-6px); }
    }
    @keyframes eduRight {
      0%, 10% { opacity: 0; transform: translateX(8px); }
      20%, 86% { opacity: 1; transform: translateX(0); }
      94%, 100% { opacity: 0; transform: translateX(6px); }
    }
  `;

  const body = `
    ${cardFrame(width, height, theme)}
    ${sectionHeader(32, 40, width - 64, config.education.title, 'Formação acadêmica e credencial cloud', theme)}

    <g transform="translate(32, 82)" class="edu-left anim-static-show">
      <rect x="0" y="0" width="52" height="52" rx="10" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
      <path d="M26 14l14 7-14 7-14-7 14-7z" fill="none" stroke="${theme.accent}" stroke-width="1.9" stroke-linejoin="round"/>
      <path d="M18 24.5v8.5c0 1.8 3.6 3.5 8 3.5s8-1.7 8-3.5v-8.5" fill="none" stroke="${theme.accent}" stroke-width="1.8" stroke-linecap="round"/>
      <text x="70" y="13" font-size="10.8" font-weight="700" fill="${theme.accent}">${escapeXml(degree.label.toUpperCase())}</text>
      <text x="70" y="34" font-size="14.5" font-weight="700" fill="${theme.text}">${escapeXml(degree.name)}</text>
      <text x="70" y="54" font-size="12" fill="${theme.muted}">${escapeXml(degree.institution)}</text>
    </g>

    <line x1="664" y1="80" x2="664" y2="156" stroke="${theme.border}" stroke-width="1"/>

    <g transform="translate(696, 82)" class="edu-right anim-static-show">
      <rect x="0" y="0" width="52" height="52" rx="10" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
      ${renderIcon('aws', theme.accent, 28, 12, 12)}
      <text x="70" y="13" font-size="10.8" font-weight="700" fill="${theme.accent}">${escapeXml(certification.label.toUpperCase())}</text>
      <text x="70" y="34" font-size="14.5" font-weight="700" fill="${theme.text}">${escapeXml(certification.name)}</text>
      <text x="70" y="54" font-size="12" fill="${theme.muted}">${escapeXml(certification.issuer)}</text>
    </g>
  `;

  return wrapSvg({
    width,
    height,
    title: 'Formação acadêmica e certificação AWS',
    desc: `${degree.name} (${degree.institution}). Certificação: ${certification.name}.`,
    fontCss,
    extraStyles,
    body
  });
}

function formatNumber(n) {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return '—';
  return new Intl.NumberFormat('pt-BR').format(Number(n));
}

// Card 4: Stats as vertical towers of stacked blocks dropping in, using log10 scale
async function renderStatsCard(config, githubData, theme, font400Buf, font700Buf) {
  const width = 628;
  const height = 316;
  const cycle = config.animation?.cycleSeconds ?? 12;
  const isAvailable = githubData?.status === 'ok';
  const stats = githubData?.stats ?? {};

  const colsDef = [
    { label: 'Commits', value: isAvailable ? stats.commits : null },
    { label: 'PRs', value: isAvailable ? stats.pullRequests : null },
    { label: 'Issues', value: isAvailable ? stats.issues : null },
    { label: 'Estrelas', value: isAvailable ? stats.stars : null },
    { label: 'Repos', value: isAvailable ? stats.publicRepos : null }
  ];

  const maxLog = Math.max(
    1,
    ...colsDef.map((c) => (typeof c.value === 'number' && c.value > 0 ? Math.log10(c.value + 1) : 0))
  );

  const maxBlocks = 9;
  const blockW = 48;
  const blockH = 11;
  const blockGap = 4;
  const baseY = 230;
  const colSpacing = 112;
  const startX = 66;

  const towerSvgs = [];
  const dropRules = [];

  colsDef.forEach((col, ci) => {
    const x = startX + ci * colSpacing;
    const cx = x + blockW / 2;
    const valKnown = typeof col.value === 'number';
    const filled = valKnown
      ? col.value === 0
        ? 0
        : Math.max(1, Math.min(maxBlocks, Math.round((Math.log10(col.value + 1) / maxLog) * maxBlocks)))
      : 0;

    // Ghost guide blocks behind each tower
    for (let b = 0; b < maxBlocks; b += 1) {
      const y = baseY - (b + 1) * (blockH + blockGap);
      towerSvgs.push(
        `<rect x="${x}" y="${y}" width="${blockW}" height="${blockH}" rx="2.5" fill="${theme.levels[0]}"/>`
      );
    }

    // Stacked blocks dropping into place from bottom to top
    for (let b = 0; b < filled; b += 1) {
      const y = baseY - (b + 1) * (blockH + blockGap);
      const ratio = b / Math.max(1, maxBlocks - 1);
      const fill = ratio > 0.72 ? theme.levels[4] : ratio > 0.42 ? theme.levels[3] : ratio > 0.18 ? theme.levels[2] : theme.levels[1];
      const stepIdx = `${ci}_${b}`;
      const pStart = 2 + ci * 2.6 + b * 1.1;
      dropRules.push(`
        .tb-${stepIdx} { animation-name: drop_${stepIdx}; }
        @keyframes drop_${stepIdx} {
          0%, ${pStart.toFixed(1)}% { opacity: 0; transform: translateY(-22px); }
          ${(pStart + 4).toFixed(1)}%, 86% { opacity: 1; transform: translateY(0); }
          94%, 100% { opacity: 0; transform: translateY(10px); }
        }
      `);
      towerSvgs.push(
        `<rect x="${x}" y="${y}" width="${blockW}" height="${blockH}" rx="2.5" fill="${fill}" class="tower-blk tb-${stepIdx} anim-static-show"/>`
      );
    }

    // Value label right on top of the active tower (or cleanly above ghost guide blocks when unavailable)
    const topBlockY = valKnown
      ? filled > 0
        ? baseY - filled * (blockH + blockGap)
        : baseY - 12
      : baseY - maxBlocks * (blockH + blockGap);
    const valY = topBlockY - 10;
    towerSvgs.push(
      `<text x="${cx}" y="${valY}" text-anchor="middle" font-size="13" font-weight="700" fill="${valKnown ? theme.accent : theme.muted}">${formatNumber(col.value)}</text>`
    );
    towerSvgs.push(
      `<text x="${cx}" y="${baseY + 18}" text-anchor="middle" font-size="11.5" fill="${theme.text}">${escapeXml(col.label)}</text>`
    );
  });

  const statusBadge = isAvailable
    ? {
        text: githubData.partial ? 'PARCIAL' : 'DADOS REAIS',
        bg: `${theme.accent}20`,
        border: theme.accent,
        color: theme.accent
      }
    : {
        text: 'INDISPONÍVEL',
        bg: theme.surface,
        border: theme.border,
        color: theme.muted
      };

  const followersNote =
    isAvailable && typeof stats.followers === 'number'
      ? ` · Seguidores: ${formatNumber(stats.followers)}`
      : '';

  const footerText = isAvailable
    ? `Escala logarítmica · API GraphQL (${githubData.fetchedAt || 'atual'})${followersNote}`
    : 'Escala logarítmica · aguardando GITHUB_TOKEN (sem dados simulados).';

  const extraStyles = `
    .tower-blk {
      opacity: 1;
      transform: none;
      animation-duration: ${cycle}s;
      animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
      animation-iteration-count: infinite;
    }
    ${dropRules.join('\n')}
  `;

  const fontCss = await buildFontFaceCss(
    font400Buf,
    font700Buf,
    ['Estatísticas do GitHub', ...colsDef.map((c) => c.label), statusBadge.text, footerText, '0123456789.—'].join(' ')
  );

  const body = `
    ${cardFrame(width, height, theme)}
    ${sectionHeader(32, 40, width - 64, 'Estatísticas do GitHub', null, theme, { badge: statusBadge })}
    <line x1="36" y1="${baseY + 1}" x2="${width - 36}" y2="${baseY + 1}" stroke="${theme.border}" stroke-width="1"/>
    ${towerSvgs.join('\n')}
    <line x1="32" y1="${height - 40}" x2="${width - 32}" y2="${height - 40}" stroke="${theme.border}" stroke-width="1"/>
    <text x="32" y="${height - 19}" font-size="10.2" fill="${theme.muted}">${escapeXml(footerText)}</text>
  `;

  return wrapSvg({
    width,
    height,
    title: 'Estatísticas do GitHub',
    desc: isAvailable
      ? `Commits: ${stats.commits}, PRs: ${stats.pullRequests}, Issues: ${stats.issues}, Estrelas: ${stats.stars}, Repos: ${stats.publicRepos}.`
      : 'Estatísticas do GitHub indisponíveis sem GITHUB_TOKEN.',
    fontCss,
    extraStyles,
    body
  });
}

// Card 5: Languages 10x10 matrix filling in square by square
async function renderLanguagesCard(config, githubData, theme, font400Buf, font700Buf) {
  const width = 628;
  const height = 316;
  const cycle = config.animation?.cycleSeconds ?? 12;
  const isAvailable = githubData?.status === 'ok';
  const rawLangs = isAvailable && Array.isArray(githubData.languages) ? githubData.languages : [];

  const paletteDark = ['#2DD4BF', '#14B8A6', '#0D9488', '#38BDF8', '#64748B', '#334155'];
  const paletteLight = ['#0F766E', '#14B8A6', '#0284C7', '#0E7490', '#64748B', '#94A3B8'];
  const palette = theme.bg === '#0D1117' ? paletteDark : paletteLight;

  let displayLangs = [];
  if (rawLangs.length > 0) {
    const top = rawLangs.slice(0, 5);
    const restPct = rawLangs.slice(5).reduce((sum, l) => sum + Number(l.percentage || 0), 0);
    displayLangs = top.map((l, i) => ({
      name: l.name,
      percentage: Number(l.percentage || 0),
      color: palette[i % palette.length]
    }));
    if (restPct > 0.1) {
      displayLangs.push({
        name: 'Outras',
        percentage: Number(restPct.toFixed(1)),
        color: palette[5]
      });
    }
  }

  const cellColors = [];
  if (displayLangs.length > 0) {
    displayLangs.forEach((lang) => {
      const count = Math.round(lang.percentage);
      for (let i = 0; i < count && cellColors.length < 100; i += 1) {
        cellColors.push(lang.color);
      }
    });
    while (cellColors.length < 100) {
      cellColors.push(displayLangs[displayLangs.length - 1].color);
    }
  }

  const sq = 15.5;
  const gap = 3.2;
  const gridX = 36;
  const gridY = 82;
  const matrixSvgs = [];
  const waveRules = [];

  for (let b = 0; b < 20; b += 1) {
    const pStart = 2 + b * 1.1;
    waveRules.push(`
      .lg-${b} { animation-name: lgWave${b}; }
      @keyframes lgWave${b} {
        0%, ${pStart.toFixed(1)}% { opacity: 0.12; transform: scale(0.75); }
        ${(pStart + 3.2).toFixed(1)}%, 86% { opacity: 1; transform: scale(1); }
        94%, 100% { opacity: 0.12; transform: scale(0.75); }
      }
    `);
  }

  for (let r = 0; r < 10; r += 1) {
    for (let c = 0; c < 10; c += 1) {
      const idx = r * 10 + c;
      const x = (gridX + c * (sq + gap)).toFixed(1);
      const y = (gridY + r * (sq + gap)).toFixed(1);
      const bucket = Math.floor(idx / 5);
      if (cellColors[idx]) {
        matrixSvgs.push(`<rect x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.6" fill="${theme.levels[0]}"/>`);
        matrixSvgs.push(`<rect x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.6" fill="${cellColors[idx]}" class="lang-sq lg-${bucket} anim-static-show"/>`);
      } else {
        matrixSvgs.push(`<rect x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.6" fill="${theme.levels[0]}"/>`);
      }
    }
  }

  let legendSvg = '';
  if (displayLangs.length > 0) {
    legendSvg = displayLangs
      .map((lang, i) => {
        const ly = 102 + i * 28;
        return `
          <rect x="260" y="${ly - 10}" width="11" height="11" rx="2" fill="${lang.color}"/>
          <text x="280" y="${ly}" font-size="12" fill="${theme.text}">${escapeXml(lang.name)}</text>
          <text x="${width - 32}" y="${ly}" text-anchor="end" font-size="12" font-weight="700" fill="${theme.accent}">${lang.percentage.toFixed(1)}%</text>
        `;
      })
      .join('\n');
  } else {
    legendSvg = `
      <rect x="260" y="128" width="330" height="82" rx="8" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1" stroke-dasharray="4 4"/>
      <text x="425" y="162" text-anchor="middle" font-size="12" font-weight="700" fill="${theme.muted}">Dados indisponíveis</text>
      <text x="425" y="182" text-anchor="middle" font-size="10.8" fill="${theme.muted}">Aguardando consulta à API</text>
      <text x="425" y="197" text-anchor="middle" font-size="10.8" fill="${theme.muted}">com GITHUB_TOKEN.</text>
    `;
  }

  const footerText =
    displayLangs.length > 0
      ? 'Cada quadrado equivale a ~1% dos bytes analisados.'
      : 'Nenhuma distribuição simulada — matriz reservada para dados reais.';

  const extraStyles = `
    .lang-sq {
      opacity: 1;
      transform: none;
      transform-box: fill-box;
      transform-origin: center;
      animation-duration: ${cycle}s;
      animation-timing-function: ease-out;
      animation-iteration-count: infinite;
    }
    ${waveRules.join('\n')}
  `;

  const fontCss = await buildFontFaceCss(
    font400Buf,
    font700Buf,
    ['Linguagens mais utilizadas', 'matriz 10 × 10', ...displayLangs.map((l) => l.name), footerText, 'Dados indisponíveis Aguardando consulta à API com GITHUB_TOKEN.'].join(' ')
  );

  const body = `
    ${cardFrame(width, height, theme)}
    ${sectionHeader(32, 40, width - 64, 'Linguagens mais utilizadas', 'matriz 10 × 10', theme)}
    ${matrixSvgs.join('')}
    ${legendSvg}
    <line x1="32" y1="${height - 40}" x2="${width - 32}" y2="${height - 40}" stroke="${theme.border}" stroke-width="1"/>
    <text x="32" y="${height - 19}" font-size="10.5" fill="${theme.muted}">${escapeXml(footerText)}</text>
  `;

  return wrapSvg({
    width,
    height,
    title: 'Linguagens mais utilizadas',
    desc:
      displayLangs.length > 0
        ? displayLangs.map((l) => `${l.name}: ${l.percentage.toFixed(1)}%`).join(', ')
        : 'Distribuição de linguagens aguardando dados da API do GitHub.',
    fontCss,
    extraStyles,
    body
  });
}

// Card 6: Streak / Contributions with full-year graph, side stats panel (total, current, longest + dates), day-by-day light-up
async function renderContributionsCard(config, githubData, theme, font400Buf, font700Buf) {
  const width = 1280;
  const height = 274;
  const cycle = config.animation?.cycleSeconds ?? 12;
  const isAvailable =
    githubData?.status === 'ok' &&
    Array.isArray(githubData?.contributions?.weeks) &&
    githubData.contributions.weeks.length > 0;

  const MONTHS_PT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const sq = 13.8;
  const gap = 3.2;
  const pitch = sq + gap; // 17
  const cols = 53;
  const startX = 68;
  const startY = 96;

  const cells = [];
  const monthLabels = [];
  const streakRules = [];
  const longestStreak = githubData?.contributions?.longestStreak ?? { count: 0, start: null, end: null };
  const currentStreak = githubData?.contributions?.currentStreak ?? 0;

  let streakOrder = 0;
  if (isAvailable) {
    const weeks = githubData.contributions.weeks.slice(-cols);
    let lastMonth = -1;
    const totalStreakDays = Math.max(1, longestStreak.count);
    weeks.forEach((week, wi) => {
      if (week.length > 0) {
        const m = Number(String(week[0].date).slice(5, 7)) - 1;
        if (m !== lastMonth && m >= 0 && m < 12) {
          monthLabels.push(
            `<text x="${(startX + wi * pitch).toFixed(1)}" y="83" font-size="10.2" fill="${theme.muted}">${MONTHS_PT[m]}</text>`
          );
          lastMonth = m;
        }
      }
      week.forEach((day, di) => {
        const x = (startX + wi * pitch).toFixed(1);
        const y = (startY + di * pitch).toFixed(1);
        const fill = theme.levels[Math.min(4, Math.max(0, Number(day.level || 0)))];
        const inLongest =
          longestStreak.count > 0 &&
          longestStreak.start &&
          longestStreak.end &&
          day.date >= longestStreak.start &&
          day.date <= longestStreak.end &&
          day.count > 0;

        if (inLongest) {
          const pStart = 8 + (streakOrder / totalStreakDays) * 28;
          const bId = streakOrder % 40;
          if (streakOrder < 40) {
            streakRules.push(`
              .stk-${bId} { animation-name: stkLit${bId}; }
              @keyframes stkLit${bId} {
                0%, ${pStart.toFixed(1)}% { stroke-opacity: 0; filter: brightness(0.95); }
                ${(pStart + 3).toFixed(1)}%, 86% { stroke-opacity: 1; filter: brightness(1.18); }
                94%, 100% { stroke-opacity: 0; filter: brightness(0.95); }
              }
            `);
          }
          cells.push(
            `<rect x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.5" fill="${fill}" stroke="${theme.text}" stroke-width="1.4" stroke-opacity="1" class="streak-sq stk-${bId} anim-static-show"/>`
          );
          streakOrder += 1;
        } else {
          cells.push(`<rect x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.5" fill="${fill}"/>`);
        }
      });
    });
  } else {
    for (let wi = 0; wi < cols; wi += 1) {
      for (let di = 0; di < 7; di += 1) {
        const x = (startX + wi * pitch).toFixed(1);
        const y = (startY + di * pitch).toFixed(1);
        cells.push(`<rect x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.5" fill="${theme.levels[0]}"/>`);
      }
    }
  }

  const weekdayLabels = `
    <text x="32" y="${startY + 1 * pitch + 10}" font-size="10" fill="${theme.muted}">Seg</text>
    <text x="32" y="${startY + 3 * pitch + 10}" font-size="10" fill="${theme.muted}">Qua</text>
    <text x="32" y="${startY + 5 * pitch + 10}" font-size="10" fill="${theme.muted}">Sex</text>
  `;

  const subtitle = isAvailable ? 'últimos 12 meses' : 'aguardando GITHUB_TOKEN';

  const overlay = isAvailable
    ? ''
    : `
      <rect x="308" y="122" width="420" height="68" rx="9" fill="${theme.cardBg}" fill-opacity="0.95" stroke="${theme.border}" stroke-width="1"/>
      <text x="518" y="151" text-anchor="middle" font-size="12" font-weight="700" fill="${theme.text}">Histórico indisponível sem GITHUB_TOKEN</text>
      <text x="518" y="171" text-anchor="middle" font-size="10.8" fill="${theme.muted}">Nenhuma contribuição foi inventada ou simulada.</text>
    `;

  const legend = `
    <g transform="translate(806, ${height - 25})">
      <text x="0" y="10" font-size="10.2" fill="${theme.muted}">Menos</text>
      <rect x="40" y="0" width="10" height="10" rx="2" fill="${theme.levels[0]}"/>
      <rect x="54" y="0" width="10" height="10" rx="2" fill="${theme.levels[1]}"/>
      <rect x="68" y="0" width="10" height="10" rx="2" fill="${theme.levels[2]}"/>
      <rect x="82" y="0" width="10" height="10" rx="2" fill="${theme.levels[3]}"/>
      <rect x="96" y="0" width="10" height="10" rx="2" fill="${theme.levels[4]}"/>
      <text x="113" y="10" font-size="10.2" fill="${theme.muted}">Mais</text>
    </g>
  `;

  // Right summary panel: Total, Current streak, Longest streak + dates
  const panelX = 1006;
  const totalDisplay = isAvailable ? formatNumber(githubData.contributions.total) : '—';
  const currentDisplay = isAvailable ? `${formatNumber(currentStreak)} dias` : '—';
  const longestDisplay = isAvailable ? `${formatNumber(longestStreak.count)} dias` : '—';
  const longestDates =
    isAvailable && longestStreak.start && longestStreak.end
      ? `${formatDatePtBr(longestStreak.start)} → ${formatDatePtBr(longestStreak.end)}`
      : 'sem período registrado';

  const summaryPanel = `
    <line x1="988" y1="74" x2="988" y2="${height - 24}" stroke="${theme.border}" stroke-width="1"/>
    <text x="${panelX}" y="94" font-size="10.5" font-weight="700" fill="${theme.muted}">TOTAL DE CONTRIBUIÇÕES</text>
    <text x="${panelX}" y="121" font-size="22" font-weight="700" fill="${isAvailable ? theme.accent : theme.muted}">${totalDisplay}</text>

    <line x1="${panelX}" y1="136" x2="${width - 32}" y2="136" stroke="${theme.border}" stroke-width="1" stroke-dasharray="3 3"/>
    <text x="${panelX}" y="158" font-size="10.5" font-weight="700" fill="${theme.muted}">SEQUÊNCIA ATUAL</text>
    <text x="${panelX}" y="180" font-size="15" font-weight="700" fill="${isAvailable ? theme.text : theme.muted}">${currentDisplay}</text>

    <line x1="${panelX}" y1="194" x2="${width - 32}" y2="194" stroke="${theme.border}" stroke-width="1" stroke-dasharray="3 3"/>
    <text x="${panelX}" y="216" font-size="10.5" font-weight="700" fill="${theme.muted}">MAIOR SEQUÊNCIA</text>
    <text x="${panelX}" y="238" font-size="15" font-weight="700" fill="${isAvailable ? theme.accentSecondary || theme.accent : theme.muted}">${longestDisplay}</text>
    <text x="${panelX}" y="255" font-size="10" fill="${theme.muted}">${escapeXml(longestDates)}</text>
  `;

  const footerNote = isAvailable
    ? 'A maior sequência acende dia a dia dentro do ciclo da animação.'
    : 'Calendário atualizado diariamente pelo GitHub Actions.';

  const extraStyles = `
    .streak-sq {
      animation-duration: ${cycle}s;
      animation-timing-function: ease-out;
      animation-iteration-count: infinite;
    }
    ${streakRules.join('\n')}
  `;

  const fontCss = await buildFontFaceCss(
    font400Buf,
    font700Buf,
    [
      'Histórico de contribuições',
      subtitle,
      footerNote,
      ...MONTHS_PT,
      'Seg Qua Sex Menos Mais TOTAL DE CONTRIBUIÇÕES SEQUÊNCIA ATUAL MAIOR SEQUÊNCIA dias sem período registrado',
      longestDates,
      'Histórico indisponível sem GITHUB_TOKEN Nenhuma contribuição foi inventada ou simulada.'
    ].join(' ')
  );

  const body = `
    ${cardFrame(width, height, theme)}
    ${sectionHeader(32, 40, width - 64, 'Histórico de contribuições', subtitle, theme)}
    ${monthLabels.join('')}
    ${weekdayLabels}
    ${cells.join('')}
    ${overlay}
    ${summaryPanel}
    <text x="32" y="${height - 15}" font-size="10.2" fill="${theme.muted}">${escapeXml(footerNote)}</text>
    ${legend}
  `;

  return wrapSvg({
    width,
    height,
    title: 'Histórico de contribuições do GitHub',
    desc: isAvailable
      ? `Total: ${githubData.contributions.total}. Sequência atual: ${currentStreak} dias. Maior sequência: ${longestStreak.count} dias (${longestDates}).`
      : 'Calendário de contribuições aguardando dados da API GraphQL do GitHub.',
    fontCss,
    extraStyles,
    body
  });
}

async function renderLinkCard(link, idx, config, theme, font400Buf, font700Buf) {
  const width = 410;
  const height = 78;
  const cycle = config.animation?.cycleSeconds ?? 12;
  const pStart = 2 + idx * 4;

  const extraStyles = `
    .link-body {
      opacity: 1;
      animation: lnkIn ${cycle}s ease-out infinite;
    }
    @keyframes lnkIn {
      0%, ${pStart}% { opacity: 0.25; }
      ${pStart + 8}%, 88% { opacity: 1; }
      95%, 100% { opacity: 0.25; }
    }
  `;

  const fontCss = await buildFontFaceCss(font400Buf, font700Buf, `${link.label} ${link.handle} →`);
  const body = `
    ${cardFrame(width, height, theme)}
    <g class="link-body anim-static-show">
      <rect x="0.5" y="16" width="3.5" height="${height - 32}" rx="1.5" fill="${theme.accent}"/>
      <rect x="20" y="17" width="44" height="44" rx="9" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
      ${renderIcon(link.icon, theme.accent, 22, 31, 28)}
      <text x="78" y="34" font-size="14" font-weight="700" fill="${theme.text}">${escapeXml(link.label)}</text>
      <text x="78" y="54" font-size="11.2" fill="${theme.muted}">${escapeXml(link.handle)}</text>
      <text x="${width - 24}" y="44" text-anchor="end" font-size="16" font-weight="700" fill="${theme.accent}">→</text>
    </g>
  `;

  return wrapSvg({
    width,
    height,
    title: `${link.label} — ${link.handle}`,
    desc: `Link profissional para ${link.label}: ${link.url}`,
    fontCss,
    extraStyles,
    body
  });
}

// Card 9: Footer with typing animation of "git push origin main", square progress bar, "Everything up-to-date."
async function renderFooterCard(config, theme, font400Buf, font700Buf) {
  const width = 1280;
  const height = 148;
  const cycle = config.animation?.cycleSeconds ?? 12;

  const barCount = 28;
  const sqW = 18;
  const sqGap = 5;
  const barStartX = 32;
  const barY = 82;

  const barSquares = [];
  const barStyles = [];
  for (let i = 0; i < barCount; i += 1) {
    const ratio = i / (barCount - 1);
    const fill = ratio > 0.72 ? theme.levels[4] : ratio > 0.45 ? theme.levels[3] : ratio > 0.2 ? theme.levels[2] : theme.levels[1];
    barSquares.push(`<rect x="${barStartX + i * (sqW + sqGap)}" y="${barY}" width="${sqW}" height="12" rx="2.2" fill="${theme.levels[0]}"/>`);
    barSquares.push(`<rect x="${barStartX + i * (sqW + sqGap)}" y="${barY}" width="${sqW}" height="12" rx="2.2" fill="${fill}" class="pb pb-${i} anim-static-show"/>`);
    const pStart = 18 + i * 0.9;
    barStyles.push(
      `.pb-${i} { animation-name: pbFill${i}; } @keyframes pbFill${i} { 0%, ${pStart.toFixed(1)}% { opacity: 0; } ${(pStart + 2.5).toFixed(1)}%, 88% { opacity: 1; } 95%, 100% { opacity: 0; } }`
    );
  }

  const statusText = config.footer.status;
  const cmdText = config.footer.command;
  const cmdWidth = Math.ceil(cmdText.length * 8.6 + 8);
  const usedText = `terminal — ${config.profile.username} $ ${cmdText} ✓ ${statusText} 100%`;
  const fontCss = await buildFontFaceCss(font400Buf, font700Buf, usedText);

  const defs = `
    <clipPath id="cmd-type-clip">
      <rect x="50" y="46" width="${cmdWidth}" height="24" class="type-clip"/>
    </clipPath>
  `;

  const extraStyles = `
    .type-clip {
      animation: typeReveal ${cycle}s steps(${cmdText.length}, end) infinite;
    }
    @keyframes typeReveal {
      0%, 2% { width: 0; }
      16%, 88% { width: ${cmdWidth}px; }
      95%, 100% { width: 0; }
    }
    .cursor-sq {
      animation: cursorMove ${cycle}s steps(${cmdText.length}, end) infinite, blinkCursor 1s steps(1) infinite;
    }
    @keyframes cursorMove {
      0%, 2% { transform: translateX(-${cmdWidth - 4}px); }
      16%, 88% { transform: translateX(0); }
      95%, 100% { transform: translateX(-${cmdWidth - 4}px); }
    }
    @keyframes blinkCursor {
      0%, 49% { opacity: 1; }
      50%, 100% { opacity: 0.15; }
    }
    .pb {
      opacity: 1;
      animation-duration: ${cycle}s;
      animation-timing-function: ease-out;
      animation-iteration-count: infinite;
    }
    ${barStyles.join('\n')}
    .done-msg {
      opacity: 1;
      animation: doneReveal ${cycle}s ease-out infinite;
    }
    @keyframes doneReveal {
      0%, 45% { opacity: 0; transform: translateY(4px); }
      52%, 88% { opacity: 1; transform: translateY(0); }
      95%, 100% { opacity: 0; transform: translateY(4px); }
    }
    @media (prefers-reduced-motion: reduce) {
      .type-clip { width: ${cmdWidth}px !important; }
      .cursor-sq { transform: translateX(0) !important; }
    }
  `;

  const barEndX = barStartX + barCount * (sqW + sqGap);

  const body = `
    ${cardFrame(width, height, theme)}
    <rect x="0.5" y="0.5" width="${width - 1}" height="30" rx="12" fill="${theme.surface}"/>
    <rect x="0.5" y="18" width="${width - 1}" height="13" fill="${theme.surface}"/>
    <line x1="0.5" y1="31" x2="${width - 0.5}" y2="31" stroke="${theme.border}" stroke-width="1"/>
    <rect x="18" y="11" width="9" height="9" rx="2" fill="${theme.levels[1]}"/>
    <rect x="33" y="11" width="9" height="9" rx="2" fill="${theme.levels[2]}"/>
    <rect x="48" y="11" width="9" height="9" rx="2" fill="${theme.levels[4]}"/>
    <text x="${width / 2}" y="20" text-anchor="middle" font-size="11" fill="${theme.muted}">terminal — ${escapeXml(config.profile.username)}</text>

    <text x="32" y="64" font-size="14" font-weight="700" fill="${theme.accent}">$</text>
    <g clip-path="url(#cmd-type-clip)">
      <text x="50" y="64" font-size="14" fill="${theme.text}">${escapeXml(cmdText)}</text>
    </g>
    <rect x="${50 + cmdWidth - 4}" y="51" width="8" height="15" rx="1" fill="${theme.accent}" class="cursor-sq"/>

    ${barSquares.join('')}
    <text x="${barEndX + 12}" y="92" font-size="11.5" font-weight="700" fill="${theme.accent}" class="done-msg anim-static-show">100%</text>

    <text x="32" y="124" font-size="13" font-weight="700" fill="${theme.accentSecondary || theme.accent}" class="done-msg anim-static-show">✓ ${escapeXml(statusText)}</text>
  `;

  return wrapSvg({
    width,
    height,
    title: `Footer — ${cmdText}`,
    desc: `${cmdText} — ${statusText}`,
    fontCss,
    defs,
    extraStyles,
    body
  });
}

function generateReadme(config) {
  const linkWidth = (100 / Math.max(1, config.links.length) - 0.8).toFixed(1);
  const pictureBlock = (name, widthAttr, alt) => `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./profile/cards/${name}-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./profile/cards/${name}-light.svg" />
  <img width="${widthAttr}" src="./profile/cards/${name}-dark.svg" alt="${escapeXml(alt)}" />
</picture>`;

  const linksHtml = config.links
    .map(
      (link) => `<a href="${link.url}">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./profile/cards/link-${link.id}-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./profile/cards/link-${link.id}-light.svg" />
    <img width="${linkWidth}%" src="./profile/cards/link-${link.id}-dark.svg" alt="${escapeXml(`${link.label} — ${link.handle}`)}" />
  </picture>
</a>`
    )
    .join('\n');

  const stackNames = config.stack.rows
    .flat()
    .flatMap((g) => g.items.map((i) => i.name))
    .join(', ');

  return `<div align="center">

<!-- 1. Header animado -->
${pictureBlock('header', '100%', `Header animado de ${config.profile.fullName} — ${config.profile.title}, ${config.profile.location}.`)}

<br />

<!-- 2. Sobre mim — Git Log -->
${pictureBlock('about', '100%', 'Sobre mim em formato git log representando a trajetória profissional na área de dados de 2024 a Dezembro de 2026.')}

<br />

<!-- 3. Experiência profissional -->
${pictureBlock('experience', '100%', `Experiência profissional no ${config.experience.items[0].company} como ${config.experience.items[0].role} (${config.experience.items[0].period}).`)}

<br />

<!-- 4. Stack tecnológica -->
${pictureBlock('stack', '100%', `Stack tecnológica com 16 ferramentas: ${stackNames}.`)}

<br />

<!-- 5. Competências profissionais & 6. Em aprendizado -->
${pictureBlock('skills', '49%', `Competências profissionais: ${config.skills.items.join(', ')}.`)}
${pictureBlock('learning', '49%', `Em aprendizado: ${config.learning.items.join(', ')}.`)}

<br />

<!-- 7. Formação acadêmica e certificação AWS -->
${pictureBlock('education', '100%', `Formação: ${config.education.degree.name} pela ${config.education.degree.institution}. Certificação: ${config.education.certification.name}.`)}

<br />

<!-- 8. Estatísticas do GitHub & 9. Linguagens mais utilizadas -->
${pictureBlock('stats', '49%', 'Estatísticas do GitHub em torres verticais com escala logarítmica: commits, PRs, issues, estrelas e repositórios públicos.')}
${pictureBlock('languages', '49%', 'Matriz 10 por 10 das linguagens mais utilizadas nos repositórios públicos do GitHub.')}

<br />

<!-- 10. Histórico de contribuições -->
${pictureBlock('contributions', '100%', 'Histórico de contribuições do GitHub com total, sequência atual e maior sequência destacada com datas.')}

<br />

<!-- 11. Links profissionais -->
${linksHtml}

<br />

<!-- 12. Footer animado -->
${pictureBlock('footer', '100%', `Footer animado exibindo ${config.footer.command} e ${config.footer.status}`)}

</div>
`;
}

async function readGithubData() {
  try {
    const raw = await fs.readFile(DATA_PATH, 'utf8');
    return JSON.parse(raw);
  } catch {
    return { status: 'unavailable', stats: {}, languages: [], contributions: { weeks: [] } };
  }
}

async function main() {
  const [configRaw, githubData, font400Buf, font700Buf] = await Promise.all([
    fs.readFile(CONFIG_PATH, 'utf8'),
    readGithubData(),
    fs.readFile(FONT_400_PATH),
    fs.readFile(FONT_700_PATH)
  ]);
  const config = JSON.parse(configRaw);

  await fs.mkdir(CARDS_DIR, { recursive: true });
  const generated = [];

  for (const [mode, theme] of Object.entries(config.themes)) {
    const tasks = [
      ['header', await renderHeaderCard(config, mode, theme, font400Buf, font700Buf)],
      ['about', await renderAboutCard(config, theme, font400Buf, font700Buf)],
      ['experience', await renderExperienceCard(config, theme, font400Buf, font700Buf)],
      ['stack', await renderStackCard(config, theme, font400Buf, font700Buf)],
      ['skills', await renderSkillsCard(config, theme, font400Buf, font700Buf)],
      ['learning', await renderLearningCard(config, theme, font400Buf, font700Buf)],
      ['education', await renderEducationCard(config, theme, font400Buf, font700Buf)],
      ['stats', await renderStatsCard(config, githubData, theme, font400Buf, font700Buf)],
      ['languages', await renderLanguagesCard(config, githubData, theme, font400Buf, font700Buf)],
      ['contributions', await renderContributionsCard(config, githubData, theme, font400Buf, font700Buf)],
      ...(await Promise.all(
        config.links.map(async (link, idx) => [
          `link-${link.id}`,
          await renderLinkCard(link, idx, config, theme, font400Buf, font700Buf)
        ])
      )),
      ['footer', await renderFooterCard(config, theme, font400Buf, font700Buf)]
    ];

    for (const [name, svg] of tasks) {
      const fileName = `${name}-${mode}.svg`;
      const outPath = path.join(CARDS_DIR, fileName);
      await fs.writeFile(outPath, svg, 'utf8');
      generated.push({ fileName, bytes: Buffer.byteLength(svg, 'utf8') });
    }
  }

  const readmeContent = generateReadme(config);
  await fs.writeFile(README_PATH, readmeContent, 'utf8');

  console.log(`Gerados ${generated.length} cards SVG em profile/cards/ e README.md atualizado.`);
  const totalKb = (generated.reduce((s, g) => s + g.bytes, 0) / 1024).toFixed(1);
  console.log(`Tamanho total combinado: ${totalKb} KB`);
}

main().catch((error) => {
  console.error('Erro ao gerar cards SVG:', error);
  process.exitCode = 1;
});
