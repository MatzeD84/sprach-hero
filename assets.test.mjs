import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, copyFile, writeFile, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

test('asset versions stay valid across LF and CRLF checkouts', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sprach-hero-assets-'));
  try {
    await mkdir(path.join(root, 'scripts'));
    await mkdir(path.join(root, 'public'));
    await copyFile('scripts/version-assets.mjs', path.join(root, 'scripts/version-assets.mjs'));
    const fixtures = {
      'index.html': '<script type="module" src="/app.js"></script>\n',
      'app.js': 'import { x } from "./child.js";\nconsole.log(x);\n',
      'child.js': 'export const x = 1;\n',
      'style.css': 'body { color: green; }\n',
      'icon.svg': '<svg xmlns="http://www.w3.org/2000/svg">\n</svg>\n',
      'manifest.webmanifest': '{\n"name":"Test"\n}\n',
      'sw.js': 'const VERSION = "old";\nconst ASSETS = [];\n',
    };
    for (const [file, content] of Object.entries(fixtures)) await writeFile(path.join(root, 'public', file), content);
    const run = (...args) => spawnSync(process.execPath, ['scripts/version-assets.mjs', ...args], { cwd: root, encoding: 'utf8' });
    assert.equal(run().status, 0);
    const before = await readFile(path.join(root, 'public/sw.js'), 'utf8');
    for (const file of await readdir(path.join(root, 'public'))) {
      const target = path.join(root, 'public', file);
      await writeFile(target, (await readFile(target, 'utf8')).replace(/\n/g, '\r\n'));
    }
    const check = run('--check');
    assert.equal(check.status, 0, check.stdout + check.stderr);
    assert.equal(run().status, 0);
    assert.equal((await readFile(path.join(root, 'public/sw.js'), 'utf8')).replace(/\r\n/g, '\n'), before);
  } finally {
    assert.equal(path.dirname(path.resolve(root)), path.resolve(tmpdir()));
    assert.ok(path.basename(root).startsWith('sprach-hero-assets-'));
    await rm(root, { recursive: true, force: true });
  }
});
