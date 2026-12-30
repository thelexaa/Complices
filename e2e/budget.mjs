// Size budget of a build: the whole app is one HTML file, its gzip size is what a first visit downloads.
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

// Three languages of interface and game content live in that file. Measured for 1.0 (December 2026): dist 250 kB,
// dist-web 276 kB (with PeerJS), dist-native 255 kB; the French-only release was 175, 202 and 182 kB.
// The limits leave about 5 % of headroom: a jump beyond that must be looked at.
const BUDGET = { dist: 265000, 'dist-web': 290000, 'dist-native': 265000 };
const dir = process.argv[2];
if (!BUDGET[dir]) throw new Error(`usage: node e2e/budget.mjs ${Object.keys(BUDGET).join('|')}`);
const size = gzipSync(readFileSync(new URL(`../${dir}/index.html`, import.meta.url)), { level: 9 }).length;
console.log(`${dir}/index.html: ${size} bytes gzip (budget ${BUDGET[dir]})`);
if (size > BUDGET[dir]) process.exit(1);
