// Draws every SVG card of the profile README. Pure: figures in, { 'name-dark.svg': '<svg…' } out.
//
// GitHub shows these inside <img>, so each file has to stand alone: no scripts, no external
// fonts, and motion only through CSS (SMIL would ignore prefers-reduced-motion).

import { existsSync, readFileSync } from 'node:fs';
import { QUOTES } from './quotes.mjs';

// Widths on the page, so the sizes below are real pixels. GitHub's column is about 830px: two
// HALF cards or three THIRD cards share a row there, and wrap into one column on a phone.
const FULL = 480;
const HALF = 400;
const THIRD = 264;
const PAIR_HEIGHT = 322; // stack and year sit side by side

const THEMES = {
  dark: { ink: '#f5f5f7', sub: '#a1a1a6', lit: '#ffffff', link: '#4aa3ff', dim: 0.55 },
  light: { ink: '#1d1d1f', sub: '#6e6e73', lit: '#000000', link: '#0066cc', dim: 0.57 },
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const fontOf = (card) => {
  const file = new URL(`../fonts/${card}.woff2`, import.meta.url);
  return existsSync(file) ? readFileSync(file).toString('base64') : '';
};

function text(x, y, size, weight, fill, content, extra = '') {
  const spacing = (size >= 34 ? -0.045 : size >= 20 ? -0.03 : -0.01) * size;
  return `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" letter-spacing="${spacing.toFixed(2)}" fill="${fill}" ${extra}>${content}</text>`;
}

const lines = (x, y, size, leading, weight, fill, rows) =>
  rows.map((row, i) => text(x, y + i * leading, size, weight, fill, esc(row))).join('');

// Titanium letters with a band of light crossing them. The band rests off-canvas.
let maskId = 0;
function lit(width, height, delay, content, cycle = 11) {
  const id = `m${maskId++}`;
  return `<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${width}" height="${height}">
<rect width="${width}" height="${height}" fill="#fff" fill-opacity="var(--dim)"/>
<rect class="light" x="-250" width="250" height="${height}" fill="url(#band)" style="animation-duration:${cycle}s;animation-delay:${delay}s"/></mask>
<g mask="url(#${id})">${content}</g>`;
}

function card(name, theme, height, body, { css = '', label, width = FULL } = {}) {
  const t = THEMES[theme];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(label)}">
<style>
@font-face{font-family:Inter;font-weight:100 900;src:url(data:font/woff2;base64,${fontOf(name)}) format('woff2')}
svg{--dim:${t.dim}}
text{font-family:Inter,-apple-system,'Segoe UI',Helvetica,Arial,sans-serif;text-anchor:middle}
.light{animation:light 11s cubic-bezier(.45,.05,.35,1) infinite backwards}
@keyframes light{0%{transform:none}48%,100%{transform:translateX(${width + 250}px)}}
${css}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<defs><linearGradient id="band" gradientTransform="rotate(12 .5 .5)"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".45" stop-color="#fff"/><stop offset=".55" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
${body}
</svg>
`;
}

// ---------- the cards ----------

function name(theme) {
  const t = THEMES[theme];
  // Letters thin out as the light reaches them, so the finest strokes are also the brightest.
  const wave = [...'Adonys Pereda'].map((c, i) => (c === ' ' ? c : `<tspan style="animation-delay:${(0.1 + 0.22 * i).toFixed(2)}s">${c}</tspan>`)).join('');
  return card('name', theme, 104, `<g class="focus">${lit(FULL, 104, 1, text(FULL / 2, 60, 68, 750, t.lit, wave, 'class="wave"'), 9)}</g>
<g class="rise">${text(FULL / 2, 95, 17, 600, t.ink, 'Full-stack Software Developer')}</g>`, {
    label: 'Adonys Pereda, Full-stack Software Developer',
    css: `.wave tspan{animation:weight 9s cubic-bezier(.45,0,.3,1) infinite backwards}
@keyframes weight{0%,3%,38%,100%{font-weight:750}20%{font-weight:130}}
.focus{animation:focus 1.6s cubic-bezier(.2,.7,.2,1) backwards}
@keyframes focus{from{opacity:0;filter:blur(14px)}}
.rise{animation:rise 1s .9s cubic-bezier(.2,.7,.2,1) backwards}
@keyframes rise{from{opacity:0;transform:translateY(10px)}}
.light{animation-timing-function:linear}`,
  });
}

function links(theme) {
  const t = THEMES[theme];
  const one = (width, label, body) => card('links', theme, 36, body, { label, width });
  return {
    portfolio: one(98, 'Portfolio', `<rect width="98" height="36" rx="18" fill="#0071e3"/>${text(49, 23, 15, 500, '#fff', 'Portfolio')}`),
    linkedin: one(80, 'LinkedIn', text(40, 23, 15, 500, t.link, 'LinkedIn')),
    instagram: one(92, 'Instagram', text(46, 23, 15, 500, t.link, 'Instagram')),
    status: one(120, 'open to work', `<circle cx="12" cy="18" r="4" fill="#30d158"/>${text(68, 23, 15, 400, t.sub, 'open to work')}`),
  };
}

const PHRASES = [
  ['I build SaaS products', 'with Next.js, TypeScript', '& PostgreSQL'],
  ['Multi-tenant apps, auth', '& transactional email'],
  ['Motion lover: GSAP,', 'Framer Motion & Three.js'],
];

function phrases(theme) {
  let y = 26;
  const body = PHRASES.map((rows, i) => {
    const block = `<g class="phrase" style="animation-delay:${[0, -10, -5][i]}s">${lines(HALF / 2, y, 26, 30, 600, THEMES[theme].ink, rows)}</g>`;
    y += rows.length * 30 + 14;
    return block;
  }).join('');
  return card('phrases', theme, 242, body, {
    width: HALF,
    label: PHRASES.map((rows) => rows.join(' ')).join('. '),
    css: `.phrase{transform-box:fill-box;transform-origin:center;animation:phrase 15s cubic-bezier(.4,0,.2,1) infinite}
@keyframes phrase{0%,30%{opacity:1;transform:none}37%,93%{opacity:.5;transform:scale(.88)}100%{opacity:1;transform:none}}`,
  });
}

const ABOUT = [
  ['Hi, I’m Adonys, a developer from Lima.', 'Dark sunglasses, clear code.'],
  ['I’m building FoodFlow so restaurants stop losing', 'orders between WhatsApp and the kitchen.'],
  ['My one rule: if your team needs a manual', 'to use it, I haven’t finished it yet.'],
  ['I came to the web from Java & Android,', 'and I stayed for the animations.'],
];

function about(theme) {
  const t = THEMES[theme];
  const body = ABOUT.map((rows, i) => lines(HALF / 2, 44 + i * 55, 15, 21, 500, t.ink, rows)).join('');
  return card('about', theme, 242, text(HALF / 2, 14, 13, 600, t.sub, 'About me') + body, {
    width: HALF,
    label: `About me. ${ABOUT.map((rows) => rows.join(' ')).join(' ')}`,
  });
}

const STACK = [
  ['Frontend', ['Next.js', 'React', 'TypeScript', 'Tailwind', 'Three.js'], ['Astro', 'JavaScript', 'HTML', 'CSS'], ['Framer Motion', 'GSAP', 'React Three Fiber']],
  ['Backend & data', ['Node.js', 'PostgreSQL', 'Prisma', 'SQLite', 'MySQL'], ['Drizzle', 'Zod', 'NextAuth / Better Auth', 'Resend']],
  ['Tooling', ['Vercel', 'Git', 'GitHub', 'Vitest', 'Postman'], ['Google Cloud', 'Remotion']],
  ['Also worked with', ['Java', 'Spring', 'Kotlin', 'Android Studio', 'Python']],
];

function stack(theme) {
  const t = THEMES[theme];
  let y = 58;
  const groups = STACK.map(([title, ...rows], i) => {
    const head = text(HALF / 2, y, 12, 500, t.sub, esc(title));
    const names = rows.map((row, r) => text(HALF / 2, y + 20 + r * 22, 17, 600, t.lit,
      row.map((tool, k) => `<tspan${k ? ' dx="12"' : ''}>${esc(tool)}</tspan>`).join('')));
    y += 28 + rows.length * 22;
    return head + lit(HALF, PAIR_HEIGHT, 1.5 + i * 0.6, names.join(''));
  });
  return card('stack', theme, PAIR_HEIGHT, text(HALF / 2, 28, 28, 700, t.ink, 'Tech stack') + groups.join(''), {
    width: HALF,
    label: `Tech stack. ${STACK.map(([title, ...rows]) => `${title}: ${rows.flat().join(', ')}`).join('. ')}`,
  });
}

const PROJECTS = {
  foodflow: { title: 'FoodFlow', about: ['Landing page for a restaurant-management', 'SaaS, bilingual ES/EN.'], tags: 'Next.js, Tailwind v4, Framer Motion, i18n · live' },
  korte: { title: 'Korte', about: ['Booking & scheduling SaaS for', 'barbershops. Multi-tenant PostgreSQL,', 'auth, email reminders and analytics.'], tags: 'Next.js, Prisma, PostgreSQL, GSAP · private' },
  homie: { title: 'Homie', about: ['Landing + web app to publish a pet', 'for adoption, with 3D and video.'], tags: 'Next.js 16, React 19, R3F, Remotion · public' },
  inmoleads: { title: 'InmoLeads', about: [], tags: 'Next.js, SQLite, Framer Motion · private' },
};

function project(key, theme, delay) {
  const t = THEMES[theme];
  const p = PROJECTS[key];
  const label = [p.title, p.about.join(' '), p.tags].filter(Boolean).join('. ');
  if (key === 'foodflow') {
    const x = FULL / 2;
    return card('projects', theme, 144, text(x, 14, 13, 600, t.sub, 'Featured projects')
      + lit(FULL, 144, delay, text(x, 68, 58, 700, t.lit, p.title))
      + lines(x, 94, 16, 21, 600, t.ink, p.about)
      + text(x, 138, 13, 400, t.sub, p.tags), { label: `Featured projects. ${label}` });
  }
  const x = THIRD / 2;
  return card('projects', theme, 114, lit(THIRD, 114, delay, text(x, 28, 30, 700, t.lit, p.title))
    + lines(x, 50, 13, 18, 400, t.ink, p.about)
    + text(x, 52 + p.about.length * 18, 12, 400, t.sub, p.tags), { label, width: THIRD });
}

const shortDate = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

function yearCard(theme, stats) {
  const t = THEMES[theme];
  const x = HALF / 2;
  const total = String(stats.total);
  const size = Math.min(112, Math.round(600 / total.length));
  const peak = Math.max(...stats.days.map((d) => d.count));
  const base = 256;
  const step = 360 / Math.max(1, stats.days.length);
  const bars = stats.days
    .map((d, i) => `M${(20 + step * (i + 0.5)).toFixed(1)} ${base}V${(base - (d.count / Math.max(4, peak)) * 70).toFixed(1)}`)
    .join('');
  const top = stats.languages.slice(0, 4);
  // Long language names shrink the row instead of running off the card.
  const langSize = Math.min(13, 660 / top.map((l) => `${l.name} ${l.share.toFixed(1)}%`).join('').length).toFixed(1);
  const langs = top
    .map((l, i) => `<tspan fill="${i ? t.sub : t.ink}"${i ? ' dx="10"' : ''}>${esc(l.name)} ${l.share.toFixed(1)}%</tspan>`)
    .join('');
  const label = `${stats.year} in code: ${total} contributions, ${stats.commits} commits, ${stats.longest} days longest streak`;
  return card('year', theme, PAIR_HEIGHT, text(x, 14, 13, 600, t.sub, `${stats.year} in code`)
    + lit(HALF, 122, 2, text(x, 108, size, 700, t.lit, total))
    + text(x, 138, 17, 600, t.ink, `contributions in ${stats.year}`)
    + text(x, 160, 13, 400, t.sub, `${stats.commits} commits, ${stats.longest} days longest streak`)
    + `<path class="bars" d="${bars}" fill="none" stroke="${t.ink}" stroke-width="5" stroke-linecap="round"/>`
    + text(20, base + 22, 12, 400, t.sub, shortDate(stats.days[0].date), 'style="text-anchor:start"')
    + text(x, base + 22, 12, 400, t.sub, `Last ${stats.days.length} days, peak ${peak} / day`)
    + text(HALF - 20, base + 22, 12, 400, t.sub, shortDate(stats.days.at(-1).date), 'style="text-anchor:end"')
    + text(x, 310, langSize, 600, t.ink, langs), {
    label,
    width: HALF,
    css: `.bars{animation:bars 11s 1s cubic-bezier(.3,.1,.2,1) infinite backwards}
@keyframes bars{0%{clip-path:inset(-5px 100% -5px -5px)}30%,100%{clip-path:inset(-5px)}}`,
  });
}

// Small seeded shuffle: the same seed always gives the same order.
function pick(list, n, seed) {
  const left = [...list];
  let s = seed >>> 0;
  return Array.from({ length: Math.min(n, left.length) }, () => {
    s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0;
    return left.splice(s % left.length, 1)[0];
  });
}

// Breaks a quote into rows of similar length: as few rows as fit, then the narrowest that still do.
function wrap(words, limit) {
  const fill = (max) => words.split(' ').reduce((rows, word) => {
    const last = rows.at(-1);
    if (last && last.length + 1 + word.length <= max) rows[rows.length - 1] = `${last} ${word}`;
    else rows.push(word);
    return rows;
  }, []);
  let rows = fill(limit);
  for (let max = limit - 1; fill(max).length === rows.length && fill(max).every((r) => r.length <= max); max--) rows = fill(max);
  return rows;
}

const PER_CARD = 6; // quotes that take turns on each of the two cards
const SECONDS = 12; // on screen each, enough to read the longest
const ORDER = pick(QUOTES, QUOTES.length, 7);

// Update after update walks through the whole shuffled list, so nothing comes back until the rest has been shown.
function quote(theme, update, slot) {
  const t = THEMES[theme];
  const height = 170;
  const chosen = Array.from({ length: PER_CARD }, (_, i) => ORDER[(update * PER_CARD * 2 + slot * PER_CARD + i) % ORDER.length]);
  const share = 100 / PER_CARD;
  const body = chosen.map(({ text: words, author }, i) => {
    const [size, leading, limit] = words.length <= 60 ? [24, 30, 28] : words.length <= 120 ? [20, 26, 37] : [17, 22, 46];
    const rows = wrap(`\u201c${words}\u201d`, limit);
    const top = (height - rows.length * leading - 20) / 2;
    const delay = i * SECONDS - slot * (SECONDS / 2); // the two cards change by turns
    return `<g class="quote" data-author="${esc(author)}" style="animation-delay:${delay}s"${i ? ' opacity="0"' : ''}>${lines(HALF / 2, top + size, size, leading, 600, t.ink, rows)}${text(HALF / 2, top + rows.length * leading + 16, 13, 400, t.sub, esc(author))}</g>`;
  }).join('');
  return card('quote', theme, height, body, {
    width: HALF,
    label: chosen.map((q) => `${q.text} ${q.author}`).join('. '),
    css: `.quote{animation:quote ${PER_CARD * SECONDS}s cubic-bezier(.3,0,.2,1) infinite backwards}
@keyframes quote{0%{opacity:0;transform:translateY(12px)}${(share * 0.07).toFixed(2)}%,${(share * 0.93).toFixed(2)}%{opacity:1;transform:none}${share.toFixed(2)}%,100%{opacity:0;transform:translateY(-12px)}}`,
  });
}

// ---------- entry points ----------

/** Cards whose content only changes when somebody edits this file. */
export function renderStatic() {
  const out = {};
  for (const theme of Object.keys(THEMES)) {
    maskId = 0;
    const cards = { name: name(theme), ...links(theme), phrases: phrases(theme), about: about(theme), stack: stack(theme) };
    Object.keys(PROJECTS).forEach((key, i) => { cards[key] = project(key, theme, 1 + i * 0.6); });
    for (const [key, svg] of Object.entries(cards)) out[`${key}-${theme}.svg`] = svg;
  }
  return out;
}

/** Cards the Action redraws on every run. `seed` counts the updates and decides which quotes are next. */
export function renderLive({ stats, seed }) {
  const out = {};
  for (const theme of Object.keys(THEMES)) {
    maskId = 0;
    out[`year-${theme}.svg`] = yearCard(theme, stats);
    out[`quote-${theme}.svg`] = quote(theme, seed, 0);
    out[`quote2-${theme}.svg`] = quote(theme, seed, 1);
  }
  return out;
}

export const renderCards = (input) => ({ ...renderStatic(), ...renderLive(input) });
