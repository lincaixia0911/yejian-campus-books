/**
 * 用户发布书籍时使用的封面生成器。
 * 基础书库的封面是 assets/covers 下的 .svg 文件；
 * 用户新发布的书没有固定图片，因此用标题、作者与主题即时合成一张 SVG 封面并转成 data URL。
 */

import { escapeHTML } from '../utils.js';

export const COVER_THEMES = [
  { id: 'persimmon', label: '柿纸', bg: '#EED9C4', ink: '#22342A', accent: '#D45A35', soft: '#F8EBDD', meta: '#8F5E48' },
  { id: 'forest', label: '松墨', bg: '#1F4033', ink: '#F6ECDB', accent: '#E1AC52', soft: '#2D5543', meta: '#D8C8A9' },
  { id: 'sky', label: '雾青', bg: '#C8DDD4', ink: '#153C31', accent: '#E5A84A', soft: '#E4F0EA', meta: '#4B6C5D' },
  { id: 'mustard', label: '麦黄', bg: '#E7B44B', ink: '#1F2B22', accent: '#A33E27', soft: '#F3D88F', meta: '#5B3B22' },
  { id: 'ink', label: '夜墨', bg: '#202724', ink: '#F0E3C9', accent: '#DB5F3A', soft: '#303B34', meta: '#B7AD96' },
  { id: 'plum', label: '梅棕', bg: '#56383D', ink: '#F4E4CB', accent: '#D7B36A', soft: '#6D4A50', meta: '#E7CEAE' },
  { id: 'cream', label: '米白', bg: '#F4EAD7', ink: '#25362B', accent: '#C9A04B', soft: '#FFF8EA', meta: '#7C7059' },
];

const SERIF = 'STSong, SimSun, Songti SC, serif';
const SANS = 'Microsoft YaHei, PingFang SC, Arial, sans-serif';

export function getCoverTheme(themeId) {
  return COVER_THEMES.find((theme) => theme.id === themeId) || COVER_THEMES[0];
}

function charWidth(char) {
  return /[\u0000-\u00ff]/.test(char) ? 0.56 : 1;
}

function tokenizeTitle(value) {
  const text = String(value || '').trim();
  if (!text) return ['你的下一本书'];
  const tokens = [];
  let latin = '';
  for (const char of text) {
    if (/[A-Za-z0-9.+#\-]/.test(char)) {
      latin += char;
    } else {
      if (latin) {
        tokens.push(latin);
        latin = '';
      }
      if (!/\s/.test(char)) tokens.push(char);
    }
  }
  if (latin) tokens.push(latin);
  return tokens;
}

/**
 * 将用户输入的书名折成 1-4 行，兼顾中文单字与英文单词，避免把 Python 拆成两半。
 */
export function wrapCoverTitle(value, maxWidth = 6.2, maxLines = 4) {
  const tokens = tokenizeTitle(value);
  const lines = [];
  let line = '';
  let width = 0;

  const flush = () => {
    if (line.trim()) lines.push(line.trim());
    line = '';
    width = 0;
  };

  for (const token of tokens) {
    const tokenWidth = [...token].reduce((total, char) => total + charWidth(char), 0);
    const candidate = line + token;
    if (line && width + tokenWidth > maxWidth) {
      flush();
    }
    line += token;
    width += tokenWidth;
  }
  flush();

  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = `${kept[maxLines - 1].slice(0, -1)}…`;
    return kept;
  }
  return lines.length ? lines : ['你的下一本书'];
}

function buildPattern(theme, pattern) {
  const { ink, accent, soft } = theme;
  if (pattern === 0) {
    return `<circle cx="332" cy="150" r="154" fill="${accent}" opacity=".92"/>
      <circle cx="332" cy="150" r="186" fill="none" stroke="${ink}" stroke-width="2" opacity=".28"/>
      <circle cx="332" cy="150" r="214" fill="none" stroke="${ink}" stroke-width="1.4" opacity=".16"/>`;
  }
  if (pattern === 1) {
    return `<path d="M-28 588V238C-28 144 42 90 132 90s160 54 160 148v350H-28Z" fill="${soft}" opacity=".95"/>
      <path d="M300 580V330c0-70 44-112 112-112s112 42 112 112v250H300Z" fill="${accent}" opacity=".88"/>
      <path d="M0 480h420" stroke="${ink}" stroke-width="1.4" opacity=".26"/>`;
  }
  if (pattern === 2) {
    return `<rect x="300" y="-30" width="56" height="650" fill="${accent}" opacity=".8"/>
      <rect x="372" y="-30" width="24" height="650" fill="${soft}" opacity=".8"/>
      <circle cx="92" cy="410" r="132" fill="${soft}" opacity=".55"/>
      <path d="M-40 382L460 106" stroke="${ink}" stroke-width="1.2" opacity=".22"/>`;
  }
  if (pattern === 3) {
    const vertical = Array.from({ length: 6 }, (_, index) => {
      const x = 60 * (index + 1);
      return `<path d="M${x} 0V580" stroke="${ink}" stroke-width="1" opacity=".12"/>`;
    }).join('');
    const horizontal = Array.from({ length: 9 }, (_, index) => {
      const y = 60 * (index + 1);
      return `<path d="M0 ${y}H420" stroke="${ink}" stroke-width="1" opacity=".12"/>`;
    }).join('');
    return `${vertical}${horizontal}
      <rect x="0" y="0" width="152" height="580" fill="${soft}" opacity=".76"/>
      <rect x="328" y="426" width="92" height="154" fill="${accent}" opacity=".9"/>`;
  }
  if (pattern === 4) {
    return `<circle cx="286" cy="186" r="164" fill="${soft}" opacity=".9"/>
      <circle cx="286" cy="186" r="122" fill="none" stroke="${accent}" stroke-width="22" opacity=".86"/>
      <circle cx="286" cy="186" r="68" fill="${accent}" opacity=".9"/>
      <circle cx="286" cy="186" r="196" fill="none" stroke="${ink}" stroke-width="1" opacity=".18"/>`;
  }
  if (pattern === 5) {
    return `<rect x="248" y="88" width="200" height="200" rx="26" fill="${accent}" opacity=".92" transform="rotate(18 348 188)"/>
      <rect x="268" y="330" width="162" height="162" rx="81" fill="${soft}" opacity=".9"/>
      <rect x="-42" y="362" width="302" height="92" fill="${soft}" opacity=".55" transform="rotate(-18 109 408)"/>`;
  }
  return `<path d="M-40 492C68 412 152 428 222 482c72 54 146 54 238-18v116H-40V492Z" fill="${soft}" opacity=".93"/>
      <path d="M-40 542C55 492 122 496 197 536c84 45 159 38 263-30v74H-40v-38Z" fill="${accent}" opacity=".88"/>
      <circle cx="84" cy="166" r="74" fill="none" stroke="${ink}" stroke-width="1.5" opacity=".25"/>`;
}

export function createUserCoverSVG({ title, author, themeId = 'persimmon', pattern = 0, categorySlug = '' }) {
  const theme = getCoverTheme(themeId);
  const lines = wrapCoverTitle(title);
  const maxLineWidth = Math.max(...lines.map((line) => [...line].reduce((total, char) => total + charWidth(char), 0)));
  const lineCount = lines.length;
  const baseFont = { 1: 94, 2: 68, 3: 54, 4: 44 }[lineCount] || 40;
  const fontSize = Math.max(30, Math.min(baseFont, Math.round(330 / Math.max(maxLineWidth, 1))));
  const lineHeight = fontSize * 1.13;
  const y0 = 275 - (lineCount * lineHeight) / 2 + fontSize * 0.78;
  const tspans = lines
    .map((line, index) => `<tspan x="38" y="${(y0 + index * lineHeight).toFixed(1)}">${escapeHTML(line)}</tspan>`)
    .join('');
  const titleFamily = ['literature', 'art', 'life'].includes(categorySlug) ? SERIF : SANS;
  const safeAuthor = escapeHTML(author || '页间同学');
  const safeTitle = escapeHTML(title || '你的下一本书');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="580" viewBox="0 0 420 580" role="img" aria-labelledby="user-cover-title">
  <title id="user-cover-title">${safeTitle}</title>
  <defs>
    <pattern id="user-grain" width="18" height="18" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="1.1" fill="${theme.ink}" opacity=".10"/>
      <circle cx="12" cy="11" r=".7" fill="${theme.accent}" opacity=".12"/>
    </pattern>
  </defs>
  <rect width="420" height="580" fill="${theme.bg}"/>
  <rect width="420" height="580" fill="url(#user-grain)"/>
  ${buildPattern(theme, pattern)}
  <text x="38" y="42" font-family="${SANS}" font-size="10.5" letter-spacing="2.2" fill="${theme.ink}" opacity=".78">页间 ／ CAMPUS BOOK LOOP</text>
  <text x="382" y="42" text-anchor="end" font-family="${SANS}" font-size="10.5" letter-spacing="1.4" fill="${theme.ink}" opacity=".78">NEW</text>
  <text font-family="${titleFamily}" font-size="${fontSize}" font-weight="900" letter-spacing="-2" fill="${theme.ink}">${tspans}</text>
  <path d="M38 502h344" stroke="${theme.ink}" stroke-width="1" opacity=".38"/>
  <text x="38" y="534" font-family="${SANS}" font-size="17" letter-spacing=".7" fill="${theme.ink}">著 ／ ${safeAuthor}</text>
  <text x="38" y="558" font-family="${SANS}" font-size="9.5" letter-spacing="2.3" fill="${theme.meta}">READ · PASS · REPEAT</text>
  <g transform="translate(342 522)" fill="none" stroke="${theme.accent}" stroke-width="2">
    <circle r="20"/>
    <path d="M7-8c-4-2-8-1-12 2v15c4-3 8-3 12-1V-8Zm-2 17v-17" stroke-linejoin="round"/>
  </g>
</svg>`;
}

export function createUserCoverDataUrl(book) {
  const svg = createUserCoverSVG(book);
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg).replaceAll("'", '%27').replaceAll('"', '%22')}`;
}
