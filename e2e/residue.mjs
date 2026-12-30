// No leftover of the test branch in what ships: sources, static pages, native projects.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { lstatSync, readFileSync } from 'node:fs';

const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z', 'src', 'public', 'index.html', 'capacitor.config.ts', 'android', 'ios'], { encoding: 'utf8' })
  .split('\0')
  .filter((f) => f && !/\.(png|jpe?g|webp|jar|woff2?)$/.test(f) && lstatSync(f, { throwIfNoEntry: false })?.isFile());

// Allowed: the repository name in the site's address, and the signature of the web and artifact builds only.
const SIGNATURE = "STORE ? 'by TheLeXaa' : 'beta by TheLeXaa'";
const SIGNED = ['src/ui/screens.tsx', 'src/ui/share.ts'];
const BANNED = /(?<!\p{L})(beta|bêta)(?!\p{L})|noindex|feedback|complices[.-]intl/iu;

const found = files.flatMap((f) => readFileSync(f, 'utf8').split('\n').flatMap((line, i) => {
  let rest = line.replaceAll('Complices.beta.v1', '');
  if (SIGNED.includes(f)) rest = rest.replace(SIGNATURE, '');
  return BANNED.test(rest) ? [`${f}:${i + 1}: ${line.trim().slice(0, 120)}`] : [];
}));
assert.ok(files.length > 50, `only ${files.length} files scanned`);
assert.deepEqual(found, []);
for (const f of SIGNED) assert.ok(readFileSync(f, 'utf8').includes(SIGNATURE), `${f}: signature`);
console.log(`RESIDUE OK (${files.length} files)`);
