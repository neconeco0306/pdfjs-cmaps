import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PDFParse } from 'pdf-parse';
import { cMaps } from 'pdfjs-cmaps';
import { pdfs, read, has } from '../pdfs.mjs';

test('pdf-parse 2', async () => {
  for (const { name, text } of pdfs) {
    const get = async (options) => {
      const parser = new PDFParse({ data: read(name), verbosity: 0, ...options });
      try { return (await parser.getText()).text; } finally { await parser.destroy(); }
    };
    assert.ok(!has(await get(), text), name);
    assert.ok(has(await get(cMaps), text), name);
  }
});
