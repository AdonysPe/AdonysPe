// Redraws the README cards that depend on live data, counting private repos too:
//   dist/year-{dark,light}.svg   -> this year's figures, the last 31 days and the most used languages
//   dist/quote-{dark,light}.svg  -> twelve tech quotes that take turns, other ones every three hours
// The drawing lives in cards.mjs. Needs GH_TOKEN = a classic PAT with `repo` + `read:user` scopes.

import { mkdir, writeFile } from 'node:fs/promises';
import { renderLive } from './cards.mjs';

const TOKEN = process.env.GH_TOKEN;
const OUT = process.env.OUT_DIR || 'dist';
const IGNORE = (process.env.IGNORE_LANGS || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);

if (!TOKEN) throw new Error('GH_TOKEN is missing');

async function gql(query, variables) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (json.errors) throw new Error(JSON.stringify(json.errors));
  return json.data;
}

const now = new Date();
const year = now.getUTCFullYear();

const { viewer } = await gql(
  `query($from: DateTime!, $to: DateTime!, $recentFrom: DateTime!) {
    viewer {
      recent: contributionsCollection(from: $recentFrom, to: $to) {
        contributionCalendar { weeks { contributionDays { date contributionCount } } }
      }
      contributionsCollection(from: $from, to: $to) {
        totalCommitContributions
        contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } }
      }
      repositories(first: 100, ownerAffiliations: OWNER, isFork: false) {
        nodes { languages(first: 20) { edges { size node { name } } } }
      }
    }
  }`,
  { from: `${year}-01-01T00:00:00Z`, to: now.toISOString(), recentFrom: new Date(now.getTime() - 31 * 86400000).toISOString() },
);

const cc = viewer.contributionsCollection;
const counts = {};
for (const w of cc.contributionCalendar.weeks) for (const d of w.contributionDays) counts[d.date] = d.contributionCount;

let longest = 0, run = 0;
for (const day of Object.keys(counts).sort()) {
  run = counts[day] > 0 ? run + 1 : 0;
  longest = Math.max(longest, run);
}

const sizes = {};
for (const repo of viewer.repositories.nodes) {
  for (const { size, node } of repo.languages.edges) {
    if (!IGNORE.includes(node.name.toLowerCase())) sizes[node.name] = (sizes[node.name] || 0) + size;
  }
}
const sum = Object.values(sizes).reduce((a, n) => a + n, 0) || 1;

const stats = {
  year,
  total: cc.contributionCalendar.totalContributions,
  commits: cc.totalCommitContributions,
  longest,
  days: viewer.recent.contributionCalendar.weeks
    .flatMap((w) => w.contributionDays)
    .slice(-31)
    .map((d) => ({ date: d.date, count: d.contributionCount })),
  languages: Object.entries(sizes)
    .sort((a, b) => b[1] - a[1])
    .map(([name, size]) => ({ name, share: (100 * size) / sum })),
};

const cards = renderLive({ stats, seed: Math.floor(now.getTime() / (3 * 3600000)) });
await mkdir(OUT, { recursive: true });
for (const [file, svg] of Object.entries(cards)) await writeFile(`${OUT}/${file}`, svg);
console.log(`${Object.keys(cards).length} cards: ${stats.total} contributions, longest streak ${longest}, ${stats.languages.length} languages`);
