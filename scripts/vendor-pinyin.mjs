import { readFile, writeFile } from 'node:fs/promises';
const base = new URL('../node_modules/pinyin-pro/', import.meta.url);
const meta = JSON.parse(await readFile(new URL('package.json', base), 'utf8'));
if (meta.version !== '3.29.5') throw Error('Review pinyin-pro before updating the browser asset.');
const license = await readFile(new URL('LICENSE', base), 'utf8');
const source = await readFile(new URL('dist/index.js', base), 'utf8');
// Isolate the upstream UMD bundle as an ES module; do not install browser globals.
await writeFile(new URL('../public/pinyin-pro.js', import.meta.url),
  `/* pinyin-pro ${meta.version}\n${license.replaceAll('*/', '* /')}*/\nconst exports = {}; const module = { exports };\n${source}\nexport const pinyin = exports.pinyin;\n`);
console.log('Copied pinned, locally hosted Pinyin dependency.');
