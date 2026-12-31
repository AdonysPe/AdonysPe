// Acceptance tests for the "Titanio + Peso" profile README. Run with: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const readme = readFileSync(new URL('README.md', root), 'utf8');

// What a reader (or a screen reader) gets: alt texts and prose, without markup.
const plain = readme
  .replace(/<img[^>]*?alt="([^"]*)"[^>]*>/g, ' $1 ')
  .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&amp;/g, '&')
  .replace(/\*\*/g, '')
  .replace(/\s+/g, ' ');

const images = [...readme.matchAll(/(?:src|srcset)="([^"]+)"/g)].map((m) => m[1]);

// Every SVG the README shows comes from this pure function, so no test needs the network.
const { renderCards } = await import('../.github/scripts/cards.mjs').catch(() => ({}));
const stats = {
  year: 2026, total: 688, commits: 670, longest: 41,
  days: Array.from({ length: 31 }, (_, i) => ({ date: `2026-12-${String(i + 1).padStart(2, '0')}`, count: i % 9 })),
  languages: [{ name: 'TypeScript', share: 76.2 }, { name: 'JavaScript', share: 8.8 }],
};
const render = (over = {}, seed = 1) => {
  assert.ok(renderCards, '.github/scripts/cards.mjs does not export renderCards yet');
  return renderCards({ stats: { ...stats, ...over }, seed });
};

test('keeps every phrase', () => {
  for (const phrase of [
    'Full-stack Software Developer',
    'I build SaaS products with Next.js, TypeScript & PostgreSQL',
    'Multi-tenant apps, auth & transactional email',
    'Motion lover: GSAP, Framer Motion & Three.js',
    'Hi, I’m Adonys, a developer from Lima. Dark sunglasses, clear code.',
    'I’m building FoodFlow so restaurants stop losing orders between WhatsApp and the kitchen.',
    'My one rule: if your team needs a manual to use it, I haven’t finished it yet.',
    'I came to the web from Java & Android, and I stayed for the animations.',
  ]) assert.ok(plain.includes(phrase), `missing: ${phrase}`);
});

test('presents FoodFlow first among the projects', () => {
  const projects = plain.slice(plain.indexOf('Featured projects'));
  const order = ['FoodFlow', 'Korte', 'Homie', 'InmoLeads'].map((name) => projects.indexOf(name));
  assert.ok(order.every((at) => at >= 0), 'a project is missing');
  assert.equal(Math.min(...order), order[0], 'another project comes before FoodFlow');
});

test('keeps every link clickable', () => {
  for (const url of [
    'https://adonys.es/',
    'https://www.linkedin.com/in/adonys-pereda-b01525226/',
    'https://instagram.com/imadonosky_',
    'https://foodflow.site/',
    'https://github.com/AdonysPe/Homie',
  ]) assert.ok(readme.includes(`href="${url}"`) || readme.includes(`](${url})`), `missing: ${url}`);
});

test('sends FoodFlow visitors to the live site, not to its private repo', () => {
  assert.doesNotMatch(readme, /github\.com\/AdonysPe\/FoodFlow/);
  assert.match(plain, /FoodFlow, live\./);
  for (const theme of ['dark', 'light']) assert.match(render()[`foodflow-${theme}.svg`], /i18n · live</);
});

test('ships no placeholder text', () => {
  assert.doesNotMatch(readme, /\[One line/);
});

test('shows only our own images, each with alt text and a dark and a light version', () => {
  for (const src of images) {
    const own = !/^https?:/.test(src) || src.startsWith('https://raw.githubusercontent.com/AdonysPe/AdonysPe/output/');
    assert.ok(own, `third-party image: ${src}`);
    if (!/^https?:/.test(src)) assert.ok(existsSync(new URL(src, root)), `file not in the repo: ${src}`);
  }
  for (const [img] of readme.matchAll(/<img[^>]*>/g)) assert.match(img, /alt="[^"]+"/, `no alt text: ${img}`);
  const pictures = readme.match(/<picture>[\s\S]*?<\/picture>/g) ?? [];
  assert.equal(pictures.length, (readme.match(/<img/g) ?? []).length, 'every image needs a <picture>');
  for (const p of pictures) assert.match(p, /prefers-color-scheme: dark/);
});

test('every image in the README is one we render', () => {
  const cards = render();
  for (const src of images) assert.ok(cards[src.split('/').pop()], `nobody renders ${src}`);
});

test('every card works inside a GitHub <img>', () => {
  for (const [name, svg] of Object.entries(render())) {
    assert.doesNotMatch(svg, /<script|<foreignObject|\son\w+=/i, `${name}: GitHub would drop this`);
    assert.doesNotMatch(svg.replaceAll('http://www.w3.org/2000/svg', ''), /https?:/, `${name}: loads something external`);
    assert.match(svg, /@font-face[^}]*data:font\/woff2/, `${name}: font is not embedded`);
    assert.match(svg, /prefers-reduced-motion/, `${name}: ignores reduced motion`);
    assert.doesNotMatch(svg, /<animate/, `${name}: SMIL keeps moving with reduced motion on, use CSS`);
    assert.ok(svg.length < 300_000, `${name}: ${svg.length} bytes`);
    const open = [];
    for (const [, close, tag, self] of svg.matchAll(/<(\/?)([\w:]+)(?:"[^"]*"|[^">])*?(\/?)>/g)) {
      if (close) assert.equal(open.pop(), tag, `${name}: broken XML near </${tag}>`);
      else if (!self) open.push(tag);
    }
    assert.deepEqual(open, [], `${name}: unclosed tags`);
  }
});

test('the name combines the weight wave with the moving light', () => {
  for (const theme of ['dark', 'light']) {
    const svg = render()[`name-${theme}.svg`];
    assert.ok(svg, `name-${theme}.svg is not rendered`);
    assert.equal((svg.match(/<tspan[^>]*animation-delay[^>]*>[A-Za-z]<\/tspan>/g) ?? []).length, 12, 'each letter needs its own delay');
    assert.match(svg, /@keyframes weight[^@]*font-weight/, 'no weight wave');
    assert.match(svg, /@keyframes light/, 'no moving light');
  }
});

test('the year card shows live figures, not fixed ones', () => {
  assert.match(render()['year-dark.svg'], />688</);
  const next = render({ total: 1234, year: 2027 })['year-dark.svg'];
  assert.match(next, />1234</);
  assert.match(next, /2027/);
  assert.doesNotMatch(next, />688</);
});

test('the quote card rotates several tech quotes and reshuffles on each run', () => {
  const quotes = (seed) => [...render({}, seed)['quote-dark.svg'].matchAll(/data-author="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(new Set(quotes(1)).size >= 4, 'needs at least 4 different quotes');
  const runs = new Set([1, 2, 3, 4, 5, 6].map((s) => quotes(s).join()));
  assert.ok(runs.size > 1, 'always the same quotes in the same order');
});

// The quotes of one update, as [{ author, text }].
const drawn = (update) => [...render({}, update)['quote-dark.svg'].matchAll(/data-author="([^"]+)"[^>]*>(.*?)<\/g>/g)]
  .map(([, author, body]) => ({
    author, text: [...body.matchAll(/<text[^>]*>(.*?)<\/text>/g)].slice(0, -1).map((m) => m[1]).join(' '),
  }));

test('shows a single quote at a time, taking turns', () => {
  assert.equal((readme.match(/<img src="[^"]*\/quote[^"]*"/g) ?? []).length, 1, 'the README shows more than one quote card');
  const cards = render();
  assert.deepEqual(Object.keys(cards).filter((f) => f.startsWith('quote')).sort(), ['quote-dark.svg', 'quote-light.svg']);
  const svg = cards['quote-dark.svg'];
  const cycle = Number(svg.match(/animation:quote (\d+)s/)[1]);
  const gone = Number(svg.match(/([\d.]+)%,100%\{opacity:0/)[1]);
  const starts = [...svg.matchAll(/class="quote"[^>]*animation-delay:([\d.-]+)s/g)].map((m) => Number(m[1]));
  assert.deepEqual(starts, starts.map((_, i) => (i * cycle) / starts.length), 'the turns are uneven');
  assert.ok((gone / 100) * cycle <= cycle / starts.length + 0.01, 'a quote is still there when the next one arrives');
});

test('there are many quotes, and plenty of long ones', () => {
  const all = new Map(Array.from({ length: 60 }, (_, i) => drawn(i)).flat().map((q) => [q.text, q.author]));
  assert.ok(all.size >= 45, `only ${all.size} quotes ever come up`);
  assert.ok([...all.keys()].filter((t) => t.length > 100).length >= 15, 'too few long quotes');
  assert.ok([...all.keys()].some((t) => t.length > 200), 'no really long quote');
});

test('every update brings twelve quotes, none of them in the previous one', () => {
  let last = [];
  for (let update = 0; update < 60; update++) {
    const now = drawn(update).map((q) => q.text);
    assert.equal(new Set(now).size, 12, `update ${update} repeats a quote or shows too few`);
    assert.deepEqual(now.filter((t) => last.includes(t)), [], `update ${update} repeats quotes from the one before`);
    last = now;
  }
});

test('no quote runs off the sides of its card', () => {
  for (let update = 0; update < 20; update++) {
    const svg = render({}, update)['quote-dark.svg'];
    const width = Number(svg.match(/<svg[^>]* width="(\d+)"/)[1]);
    for (const [, y, size, row] of svg.matchAll(/<text x="[\d.]+" y="([\d.-]+)" font-size="([\d.]+)"[^>]*>(.*?)<\/text>/g)) {
      assert.ok(row.length * size * 0.5 <= width, `too wide: ${row}`);
      assert.ok(y - size * 0.8 >= 0, `cut off at the top: ${row}`);
    }
  }
});

test('no text is cut off at the bottom of its card', () => {
  for (const [name, svg] of Object.entries({ ...render(), ...render({ total: 12345 }) })) {
    const height = Number(svg.match(/<svg[^>]* height="(\d+)"/)[1]);
    for (const [, y, size, words] of svg.matchAll(/<text x="[\d.]+" y="([\d.]+)" font-size="([\d.]+)"[^>]*>(.*?)<\/text>/g)) {
      assert.ok(Number(y) + Number(size) * 0.25 <= height, `${name}: "${words.replace(/<[^>]+>/g, ' ').trim()}" is cut off`);
    }
  }
});

test('fits in about a screen and a half', () => {
  const COLUMN = 830; // the README column of a GitHub profile on a desktop window
  const cards = render();
  let page = 0;
  for (const [, row] of readme.matchAll(/<p align="center">([\s\S]*?)<\/p>/g)) {
    const shown = [...row.matchAll(/<img src="([^"]+)"[^>]*?(width|height)="(\d+)"/g)].map(([, src, side, value]) => {
      const file = src.split('/').pop();
      const [, width, height] = cards[file].match(/<svg[^>]* width="(\d+)" height="(\d+)"/).map(Number);
      assert.equal(Number(value), side === 'width' ? width : height, `${file}: resized on the page, so its type is not the size we drew`);
      return { width, height };
    });
    const across = shown.reduce((sum, c) => sum + c.width + 5, 0);
    assert.ok(across <= COLUMN, `a row is ${across}px wide and would wrap`);
    page += Math.max(...shown.map((c) => c.height)) + 16;
  }
  assert.ok(page <= 1250, `${page}px tall`);
  assert.doesNotMatch(readme, /<br>/, 'blank lines only add scroll');
});

test('small type stays readable', () => {
  for (const [name, svg] of Object.entries(render())) {
    const smallest = Math.min(...[...svg.matchAll(/font-size="([\d.]+)"/g)].map((m) => Number(m[1])));
    assert.ok(smallest >= 12, `${name}: ${smallest}px`);
  }
});
