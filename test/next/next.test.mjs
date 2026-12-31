// `next build` with output: 'standalone': what is copied into a Docker image.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { cpSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pdfs, read, has } from '../pdfs.mjs';

test('Next.js, standalone', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'alone-'));
  cpSync(new URL('./.next/standalone', import.meta.url), dir, { recursive: true, verbatimSymlinks: true });
  const server = spawn(process.execPath, ['server.js'], { cwd: dir, env: { ...process.env, PORT: '3123', HOSTNAME: '127.0.0.1' }, stdio: 'inherit' });
  try {
    for (let i = 0; ; i++) {
      try { await fetch('http://127.0.0.1:3123/'); break; } catch (e) { if (i > 60) throw e; await new Promise((r) => setTimeout(r, 250)); }
    }
    for (const { name, text } of pdfs) {
      const response = await fetch('http://127.0.0.1:3123/read', { method: 'POST', body: read(name) });
      const body = await response.text();
      assert.ok(response.ok && has(JSON.parse(body).text, text), `${name}: ${body.slice(0, 300)}`);
    }
  } finally { server.kill(); }
});
