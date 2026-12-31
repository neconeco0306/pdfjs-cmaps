import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';
import { Miniflare } from 'miniflare';
import { pdfs, read, has } from '../pdfs.mjs';

test('Cloudflare Workers (workerd)', async () => {
  const { outputFiles: [{ text: script }] } = await esbuild.build({
    entryPoints: [fileURLToPath(new URL('./worker.js', import.meta.url))], bundle: true, minify: true, write: false, format: 'esm', conditions: ['workerd', 'worker', 'browser'], platform: 'neutral', mainFields: ['module', 'main'], external: ['node:*', '@napi-rs/canvas'], logLevel: 'error' });
  console.log('worker, gzipped:', gzipSync(script).length);
  const mf = new Miniflare({ modules: true, script, compatibilityDate: '2026-07-01', compatibilityFlags: ['nodejs_compat'] });
  try {
    for (const { name, text } of pdfs) {
      const get = async (path) => (await mf.dispatchFetch(`http://x/${path}`, { method: 'POST', body: read(name) })).text();
      assert.ok(!has(await get('without'), text), name);
      const got = await get('with');
      assert.ok(has(got, text), `${name}: ${got}`);
    }
  } finally { await mf.dispose(); }
});
