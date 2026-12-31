import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { cMaps, withCMaps } from 'pdfjs-cmaps';
import { pdfs, read, has, textOf, imagePdf, LATIN } from '../pdfs.mjs';

// Each version keeps its worker here, and refuses that of another version.
beforeEach(() => { delete globalThis.pdfjsWorker; });

const quiet = { verbosity: 0, useSystemFonts: true };
const versions = {
  '3.11': () => import('pdfjs3/legacy/build/pdf.js').then((m) => m.default),
  '4.10': () => import('pdfjs4/legacy/build/pdf.mjs'),
  '5.4': () => import('pdfjs54/legacy/build/pdf.mjs'),
  '5.5': () => import('pdfjs55/legacy/build/pdf.mjs'),
  '5.7': () => import('pdfjs57/legacy/build/pdf.mjs'),
  '6.5': () => import('pdfjs65/legacy/build/pdf.mjs'),
};
// The current development version, downloaded by the workflow.
if (existsSync(new URL('./dev/pdf.mjs', import.meta.url))) versions.dev = () => import('./dev/pdf.mjs');

for (const [version, load] of Object.entries(versions)) {
  test(`PDF.js ${version}`, async () => {
    const pdfjs = await load();
    console.log(`${version} is ${pdfjs.version}`);
    const wrapped = withCMaps(pdfjs);
    assert.equal(pdfs.length, 16);
    for (const { name, text } of pdfs) {
      const without = await textOf(pdfjs, { data: read(name), ...quiet });
      assert.ok(!has(without, text) && has(without, LATIN), `${name} without: ${without}`);
      for (const got of [await textOf(pdfjs, { data: read(name), ...quiet, ...cMaps }), await textOf(wrapped, { data: read(name), ...quiet })])
        assert.ok(has(got, text) && has(got, LATIN), `${name}: ${got}`);
    }
    assert.ok(has(await textOf(pdfjs, { data: read('control.pdf'), ...quiet, ...cMaps }), '請求書'));
  });
}

test('the image decoders of PDF.js still load from wasmUrl', async () => {
  const pdfjs = await versions['6.5']();
  const wasmUrl = fileURLToPath(new URL('./node_modules/pdfjs65/wasm/', import.meta.url)).replaceAll('\\', '/');
  const asked = [];
  class Spy extends cMaps.BinaryDataFactory {
    async fetch(request) { const data = await super.fetch(request); asked.push([request.kind, request.filename, data.length > 1000]); return data; }
  }
  const pixels = async (options) => {
    const task = pdfjs.getDocument({ data: imagePdf(), ...quiet, wasmUrl, ...options });
    const page = await (await task.promise).getPage(1);
    const list = await page.getOperatorList();
    const id = list.argsArray[list.fnArray.findIndex((fn) => fn === pdfjs.OPS.paintImageXObject)]?.[0];
    const image = id && await new Promise((resolve) => page.objs.get(id, resolve));
    await task.destroy();
    return image && { width: image.width, height: image.height, data: image.data && [...image.data] };
  };
  // PDF.js loads a decoder once per process, so this one has to be first.
  const got = await pixels({ ...cMaps, BinaryDataFactory: Spy });
  assert.deepEqual(asked, [['wasmUrl', 'jbig2.wasm', true]]);
  assert.ok(got?.data?.length && new Set(got.data).size > 1, JSON.stringify(got)); // a black line and a white one
  assert.deepEqual(await pixels({}), got);
});
