// Entry program for make.fun's "Boost make.fun's newest posts on X" bounty.
// The real entry is the posts on X listed in POSTS.json; this program only hands
// that list to the grader by copying it into the output directory.
// Node 22, built-in modules only. No network, no clock: two runs write the same bytes.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const repoDir = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

let raw: string;
try {
  raw = readFileSync(join(repoDir, 'POSTS.json'), 'utf8');
} catch (err) {
  fail(`cannot read POSTS.json in ${repoDir}: ${(err as Error).message}`);
}

// Sanity-check the list before handing it over, so a typo fails loudly here
// instead of being refused by the house later.
const POST_URL = /^https:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]{1,15})\/status\/(\d{1,20})(?:[?#].*)?$/;

let parsed: unknown;
try {
  parsed = JSON.parse(raw);
} catch (err) {
  fail(`POSTS.json is not valid JSON: ${(err as Error).message}`);
}

const posts = (parsed as { posts?: unknown })?.posts;
if (!Array.isArray(posts) || posts.length < 1 || posts.length > 4) {
  fail('POSTS.json must be {"posts": [...]} with 1 to 4 post addresses');
}

const handles = new Set<string>();
const ids = new Set<string>();
for (const url of posts) {
  const m = typeof url === 'string' ? POST_URL.exec(url) : null;
  if (!m) fail(`not an X post address: ${JSON.stringify(url)}`);
  if (m[1].toLowerCase() === 'makefunai') fail(`lists make.fun's own post, not ours: ${url}`);
  if (ids.has(m[2])) fail(`post listed twice: ${url}`);
  handles.add(m[1].toLowerCase());
  ids.add(m[2]);
}
if (handles.size !== 1) fail(`posts come from more than one X account: ${[...handles].join(', ')}`);

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'POSTS.json'), raw);
