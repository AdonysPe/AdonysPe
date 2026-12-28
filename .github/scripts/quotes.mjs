// Quotes about technology for the README. Each run of the Action draws five of them.
// `rows` are the line breaks on the card: keep each under ~26 characters and use 3 rows at most.
// After adding one, run `node .github/scripts/build-static.mjs --fonts` so its letters are embedded.
export const QUOTES = [
  { author: 'Linus Torvalds', rows: ['Talk is cheap.', 'Show me the code.'] },
  { author: 'Alan Kay', rows: ['The best way to predict', 'the future is to invent it.'] },
  { author: 'Edsger W. Dijkstra', rows: ['Simplicity is prerequisite', 'for reliability.'] },
  { author: 'Arthur C. Clarke', rows: ['Any sufficiently', 'advanced technology is', 'indistinguishable from magic.'] },
  { author: 'Donald Knuth', rows: ['Premature optimization', 'is the root of all evil.'] },
  { author: 'Marc Andreessen', rows: ['Software is', 'eating the world.'] },
  { author: 'Tim Berners-Lee', rows: ['This is for everyone.'] },
];
