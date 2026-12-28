// Writes the cards that do not depend on live data to assets/. Run it after editing cards.mjs:
//   node .github/scripts/build-static.mjs           redraw assets/
//   node .github/scripts/build-static.mjs --fonts   also refetch the font subsets (needed when wording changes)

import { mkdir, writeFile } from 'node:fs/promises';
import { renderStatic } from './cards.mjs';
import { QUOTES } from './quotes.mjs';

const root = new URL('../../', import.meta.url);
const FONTS = new URL('.github/fonts/', root);

// Which cards share a font file; the rest use the one named after them.
const FAMILY = { portfolio: 'links', linkedin: 'links', instagram: 'links', status: 'links', foodflow: 'projects', korte: 'projects', homie: 'projects', inmoleads: 'projects' };

async function fetchFonts() {
  const wording = {};
  for (const [file, svg] of Object.entries(renderStatic())) {
    const card = file.replace(/-(dark|light)\.svg$/, '');
    const shown = svg.replace(/<style>[\s\S]*?<\/style>/, '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&');
    wording[FAMILY[card] ?? card] = (wording[FAMILY[card] ?? card] ?? '') + shown;
  }
  // Language names and figures are not known in advance, so the year card gets all of ASCII.
  wording.year = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('');
  wording.quote = QUOTES.map((q) => q.rows.join('') + q.author).join('') + '\u201c\u201d ';

  await mkdir(FONTS, { recursive: true });
  for (const [card, words] of Object.entries(wording)) {
    const letters = [...new Set(words.replace(/\n/g, ''))].sort().join('');
    const css = await fetch(`https://fonts.googleapis.com/css2?family=Inter:opsz,wght@32,100..900&text=${encodeURIComponent(letters)}`, {
      headers: { 'User-Agent': 'Mozilla/5.0 AppleWebKit/537.36 Chrome/130.0 Safari/537.36' },
    }).then((r) => r.text());
    const url = css.match(/url\((https:[^)]+)\) format\('woff2'\)/)?.[1];
    if (!url) throw new Error(`No font for ${card}: ${css.slice(0, 200)}`);
    const font = Buffer.from(await fetch(url).then((r) => r.arrayBuffer()));
    await writeFile(new URL(`${card}.woff2`, FONTS), font);
    console.log(`fonts/${card}.woff2: ${letters.length} letters, ${font.length} bytes`);
  }
}

if (process.argv.includes('--fonts')) await fetchFonts();
await mkdir(new URL('assets/', root), { recursive: true });
const cards = renderStatic();
for (const [file, svg] of Object.entries(cards)) await writeFile(new URL(`assets/${file}`, root), svg);
console.log(`assets/: ${Object.keys(cards).length} cards`);
