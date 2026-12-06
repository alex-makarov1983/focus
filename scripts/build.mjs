// Builds app.js from the files in src/, in name order.
// The app keeps one shared scope: every src file is a piece of the same function, so they are joined, not imported.
//   node scripts/build.mjs          write app.js
//   node scripts/build.mjs --check  fail if app.js is not what src/ builds (used in CI)
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'src');
const files = readdirSync(dir).filter((f) => f.endsWith('.js')).sort();
const out = files.map((f) => readFileSync(join(dir, f), 'utf8')).join('');

try { new vm.Script(out, { filename: 'app.js' }); } catch (e) {
  console.error('app.js would not parse: ' + e.message);
  process.exit(1);
}

const target = join(root, 'app.js');
if (process.argv.includes('--check')) {
  const cur = readFileSync(target, 'utf8');
  if (cur !== out) {
    console.error('app.js is out of date: edit the files in src/, then run `npm run build` and commit app.js.');
    process.exit(1);
  }
  console.log('app.js matches src/ (' + files.length + ' files)');
} else {
  writeFileSync(target, out);
  console.log('Built app.js from ' + files.length + ' files in src/');
}
