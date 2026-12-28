// Draws every SVG card of the profile README. Pure: figures in, { 'name-dark.svg': '<svg…' } out.
//
// GitHub shows these inside <img>, so each file has to stand alone: no scripts, no external
// fonts, and motion only through CSS (SMIL would ignore prefers-reduced-motion).

import { existsSync, readFileSync } from 'node:fs';
import { QUOTES } from './quotes.mjs';

const W = 880;
const MID = W / 2;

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
  const spacing = (size >= 80 ? -0.05 : size >= 38 ? -0.035 : -0.015) * size;
  return `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" letter-spacing="${spacing.toFixed(2)}" fill="${fill}" ${extra}>${content}</text>`;
}

const lines = (y, size, leading, weight, fill, rows) =>
  rows.map((row, i) => text(MID, y + i * leading, size, weight, fill, esc(row))).join('');

// Titanium letters with a band of light crossing them. The band rests off-canvas.
let maskId = 0;
function lit(height, delay, content, cycle = 11) {
  const id = `m${maskId++}`;
  return `<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${height}">
<rect width="${W}" height="${height}" fill="#fff" fill-opacity="var(--dim)"/>
<rect class="light" x="-460" width="460" height="${height}" fill="url(#band)" style="animation-duration:${cycle}s;animation-delay:${delay}s"/></mask>
<g mask="url(#${id})">${content}</g>`;
}

function card(name, theme, height, body, { css = '', label, width = W } = {}) {
  const t = THEMES[theme];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(label)}">
<style>
@font-face{font-family:Inter;font-weight:100 900;src:url(data:font/woff2;base64,${fontOf(name)}) format('woff2')}
svg{--dim:${t.dim}}
text{font-family:Inter,-apple-system,'Segoe UI',Helvetica,Arial,sans-serif;text-anchor:middle}
.light{animation:light 11s cubic-bezier(.45,.05,.35,1) infinite backwards}
@keyframes light{0%{transform:none}48%,100%{transform:translateX(${W + 460}px)}}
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
  const wave = (word) => [...word].map((c, i) => `<tspan style="animation-delay:${(0.5 + 0.3 * i).toFixed(1)}s">${c}</tspan>`).join('');
  const big = (y, word) => text(MID, y, 212, 750, t.lit, wave(word), 'class="wave"');
  return card('name', theme, 460, `<g class="focus">${lit(460, 1, big(168, 'Adonys') + big(359, 'Pereda'), 9)}</g>
<g class="rise">${text(MID, 440, 34, 600, t.ink, 'Full-stack Software Developer')}</g>`, {
    label: 'Adonys Pereda, Full-stack Software Developer',
    css: `.wave tspan{animation:weight 9s cubic-bezier(.45,0,.3,1) infinite backwards}
@keyframes weight{0%,3%,38%,100%{font-weight:750}20%{font-weight:130}}
.focus{animation:focus 1.6s cubic-bezier(.2,.7,.2,1) backwards}
@keyframes focus{from{opacity:0;filter:blur(28px)}}
.rise{animation:rise 1s .9s cubic-bezier(.2,.7,.2,1) backwards}
@keyframes rise{from{opacity:0;transform:translateY(18px)}}
.light{animation-timing-function:linear}`,
  });
}

function links(theme) {
  const t = THEMES[theme];
  const one = (width, label, body) => card('links', theme, 52, body, { label, width });
  return {
    portfolio: one(148, 'Portfolio', `<rect width="148" height="52" rx="26" fill="#0071e3"/>${text(74, 33, 21, 500, '#fff', 'Portfolio')}`),
    linkedin: one(122, 'LinkedIn', text(61, 33, 21, 500, t.link, 'LinkedIn')),
    instagram: one(134, 'Instagram', text(67, 33, 21, 500, t.link, 'Instagram')),
    status: one(166, 'open to work', `<circle cx="16" cy="26" r="5" fill="#30d158"/>${text(94, 33, 21, 400, t.sub, 'open to work')}`),
  };
}

const PHRASES = [
  ['I build SaaS products', 'with Next.js, TypeScript', '& PostgreSQL'],
  ['Multi-tenant apps, auth', '& transactional email'],
  ['Motion lover: GSAP,', 'Framer Motion & Three.js'],
];

function phrases(theme) {
  let y = 70;
  const body = PHRASES.map((rows, i) => {
    const block = `<g class="phrase" style="animation-delay:${[0, -10, -5][i]}s">${lines(y, 58, 64, 600, THEMES[theme].ink, rows)}</g>`;
    y += rows.length * 64 + 44;
    return block;
  }).join('');
  return card('phrases', theme, 560, body, {
    label: PHRASES.map((rows) => rows.join(' ')).join('. '),
    css: `.phrase{transform-box:fill-box;transform-origin:center;animation:phrase 15s cubic-bezier(.4,0,.2,1) infinite}
@keyframes phrase{0%,30%{opacity:1;transform:none}37%,93%{opacity:.5;transform:scale(.88)}100%{opacity:1;transform:none}}`,
  });
}

const ABOUT = [
  ['Building Korte, a booking & scheduling SaaS', 'for barbershops on multi-tenant PostgreSQL.'],
  ['Full-stack TypeScript: App Router, server actions,', 'Prisma / Drizzle, auth and transactional email.'],
  ['I care about motion: GSAP, Framer Motion,', 'Three.js scenes and Remotion videos.'],
  ['Background in Java & Android; now', 'shipping web products end to end on Vercel.'],
];

function about(theme) {
  const t = THEMES[theme];
  const body = ABOUT.map((rows, i) => lines(104 + i * 116, 28, 38, 500, t.ink, rows)).join('');
  return card('about', theme, 510, text(MID, 30, 24, 600, t.sub, 'About me') + body, {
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
  const groupHeight = (rows) => 88 + rows.length * 52;
  const height = 86 + STACK.reduce((sum, [, ...rows]) => sum + groupHeight(rows), 0);
  let y = 156;
  const groups = STACK.map(([title, ...rows], i) => {
    const head = text(MID, y, 21, 500, t.sub, esc(title));
    const names = rows.map((row, r) => text(MID, y + 50 + r * 52, 38, 600, t.lit,
      row.map((tool, k) => `<tspan${k ? ' dx="26"' : ''}>${esc(tool)}</tspan>`).join('')));
    y += groupHeight(rows);
    return head + lit(height, 1.5 + i * 0.6, names.join(''));
  });
  return card('stack', theme, height, text(MID, 72, 80, 700, t.ink, 'Tech stack') + groups.join(''), {
    label: `Tech stack. ${STACK.map(([title, ...rows]) => `${title}: ${rows.flat().join(', ')}`).join('. ')}`,
  });
}

const PROJECTS = {
  foodflow: { title: 'FoodFlow', about: ['Landing page for a restaurant-management', 'SaaS, bilingual ES/EN.'], tags: 'Next.js, Tailwind v4, Framer Motion, i18n · public' },
  korte: { title: 'Korte', about: ['Booking & scheduling SaaS for barbershops. Multi-tenant', 'PostgreSQL, auth, email reminders and analytics.'], tags: 'Next.js, Prisma, PostgreSQL, GSAP · private' },
  homie: { title: 'Homie', about: ['Landing + web app to publish a pet', 'for adoption, with 3D and video.'], tags: 'Next.js 16, React 19, R3F, Remotion · public' },
  inmoleads: { title: 'InmoLeads', about: [], tags: 'Next.js, SQLite, Framer Motion · private' },
};

function project(key, theme, delay) {
  const t = THEMES[theme];
  const p = PROJECTS[key];
  const label = [p.title, p.about.join(' '), p.tags].filter(Boolean).join('. ');
  if (key === 'foodflow') {
    return card('projects', theme, 420, text(MID, 30, 24, 600, t.sub, 'Featured projects')
      + lit(420, delay, text(MID, 224, 176, 700, t.lit, p.title))
      + lines(306, 34, 44, 600, t.ink, p.about)
      + text(MID, 396, 22, 400, t.sub, p.tags), { label: `Featured projects. ${label}` });
  }
  const end = p.about.length ? 128 + p.about.length * 35 : 112;
  return card('projects', theme, end + 26, lit(end, delay, text(MID, 76, 84, 700, t.lit, p.title))
    + lines(132, 25, 35, 400, t.ink, p.about)
    + text(MID, end + 6, 20, 400, t.sub, p.tags), { label });
}

const shortDate = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

function yearCard(theme, stats) {
  const t = THEMES[theme];
  const total = String(stats.total);
  const size = Math.min(340, Math.round(1060 / total.length));
  const top = 72 + Math.round(size * 0.73);
  const peak = Math.max(...stats.days.map((d) => d.count));
  const base = top + 330;
  const step = 768 / Math.max(1, stats.days.length);
  const bars = stats.days
    .map((d, i) => `M${(56 + step * (i + 0.5)).toFixed(1)} ${base}V${(base - (d.count / Math.max(4, peak)) * 154).toFixed(1)}`)
    .join('');
  const langs = stats.languages.slice(0, 4)
    .map((l, i) => `<tspan fill="${i ? t.sub : t.ink}"${i ? ' dx="16"' : ''}>${esc(l.name)} ${l.share.toFixed(1)}%</tspan>`)
    .join('');
  const label = `${stats.year} in code: ${total} contributions, ${stats.commits} commits, ${stats.longest} days longest streak`;
  return card('year', theme, base + 130, text(MID, 30, 24, 600, t.sub, `${stats.year} in code`)
    + lit(top + 20, 2, text(MID, top, size, 700, t.lit, total))
    + text(MID, top + 62, 34, 600, t.ink, `contributions in ${stats.year}`)
    + text(MID, top + 106, 25, 400, t.sub, `${stats.commits} commits, ${stats.longest} days longest streak`)
    + `<path class="bars" d="${bars}" fill="none" stroke="${t.ink}" stroke-width="9" stroke-linecap="round"/>`
    + text(56, base + 42, 19, 400, t.sub, shortDate(stats.days[0].date), 'style="text-anchor:start"')
    + text(MID, base + 42, 19, 400, t.sub, `Last ${stats.days.length} days, peak ${peak} / day`)
    + text(824, base + 42, 19, 400, t.sub, shortDate(stats.days.at(-1).date), 'style="text-anchor:end"')
    + text(MID, base + 112, 28, 600, t.ink, langs), {
    label,
    css: `.bars{animation:bars 11s 1s cubic-bezier(.3,.1,.2,1) infinite backwards}
@keyframes bars{0%{clip-path:inset(-9px 100% -9px -9px)}30%,100%{clip-path:inset(-9px)}}`,
  });
}

// Small seeded shuffle: the same run always draws the same card, the next run another one.
function pick(list, n, seed) {
  const left = [...list];
  let s = seed >>> 0;
  return Array.from({ length: Math.min(n, left.length) }, () => {
    s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0;
    return left.splice(s % left.length, 1)[0];
  });
}

function quote(theme, seed) {
  const t = THEMES[theme];
  const chosen = pick(QUOTES, 5, seed);
  const cycle = chosen.length * 9;
  const share = 100 / chosen.length;
  const body = chosen.map(({ rows, author }, i) => {
    const y = 150 - rows.length * 33 + 30;
    const quoted = rows.map((r, k) => (k ? '' : '\u201c') + r + (k === rows.length - 1 ? '\u201d' : ''));
    return `<g class="quote" data-author="${esc(author)}" style="animation-delay:${i * 9}s"${i ? ' opacity="0"' : ''}>${lines(y, 60, 66, 700, t.ink, quoted)}${text(MID, y + rows.length * 66 - 12, 24, 400, t.sub, esc(author))}</g>`;
  }).join('');
  return card('quote', theme, 300, body, {
    label: chosen.map((q) => `${q.rows.join(' ')} ${q.author}`).join('. '),
    css: `.quote{animation:quote ${cycle}s cubic-bezier(.3,0,.2,1) infinite backwards}
@keyframes quote{0%{opacity:0;transform:translateY(22px)}${(share * 0.09).toFixed(2)}%,${(share * 0.9).toFixed(2)}%{opacity:1;transform:none}${share}%,100%{opacity:0;transform:translateY(-22px)}}`,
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

/** Cards the Action redraws on every run. */
export function renderLive({ stats, seed }) {
  const out = {};
  for (const theme of Object.keys(THEMES)) {
    maskId = 0;
    out[`year-${theme}.svg`] = yearCard(theme, stats);
    out[`quote-${theme}.svg`] = quote(theme, seed);
  }
  return out;
}

export const renderCards = (input) => ({ ...renderStatic(), ...renderLive(input) });
