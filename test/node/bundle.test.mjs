// One file, moved to an empty folder without node_modules.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';
import webpack from 'webpack';
import { pdfs, has } from '../pdfs.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
mkdirSync(join(here, 'out'), { recursive: true });
function run(file) {
  const dir = mkdtempSync(join(tmpdir(), 'alone-'));
  copyFileSync(file, join(dir, file.endsWith('.cjs') ? 'app.cjs' : 'app.mjs'));
  const app = join(dir, readdirSync(dir)[0]);
  for (const { name, text } of pdfs) {
    const out = execFileSync(process.execPath, [app, join(here, '..', 'pdfs', name)], { cwd: dir, encoding: 'utf8' });
    assert.ok(has(out, text), `${name}: ${out}`);
  }
}

for (const format of ['esm', 'cjs']) {
  test(`esbuild, one ${format} file`, async () => {
    const outfile = join(here, 'out', `esbuild.${format === 'esm' ? 'mjs' : 'cjs'}`);
    await esbuild.build({ entryPoints: [join(here, 'app.mjs')], bundle: true, minify: true, platform: 'node', format, outfile, external: ['@napi-rs/canvas'], logLevel: 'error',
      ...(format === 'cjs' && { define: { 'import.meta.url': 'here' }, banner: { js: 'const here = require("url").pathToFileURL(__filename).href;' } }) });
    run(outfile);
  });
}

test('webpack, one file', async () => {
  const stats = await new Promise((resolve, reject) => webpack({
    mode: 'production', target: 'node22', entry: join(here, 'app.mjs'), experiments: { outputModule: true },
    output: { path: join(here, 'out'), filename: 'webpack.mjs', module: true, chunkFormat: 'module', asyncChunks: false },
    externals: { '@napi-rs/canvas': 'module @napi-rs/canvas' },
  }, (e, s) => (e ? reject(e) : resolve(s))));
  assert.ok(!stats.hasErrors(), stats.toString('errors-only'));
  run(join(here, 'out', 'webpack.mjs'));
});

test('require() on a Node.js that can load ES modules', () => {
  const file = join(here, 'out', 'require.cjs');
  writeFileSync(file, `const { cMaps } = require('pdfjs-cmaps');
new cMaps.CMapReaderFactory().fetch({ name: 'H' }).then((r) => console.log(r.cMapData.length));`);
  assert.equal(execFileSync(process.execPath, [file], { encoding: 'utf8' }).trim(), '553');
});
