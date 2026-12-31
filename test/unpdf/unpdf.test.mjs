// pdfjs-dist must not be installed here: with it, unpdf reads the maps from its folder.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { cMaps, withCMaps } from 'pdfjs-cmaps';
import { pdfs, read, has, imagePdf } from '../pdfs.mjs';

const modules = {
  unpdf: [await import('unpdf'), () => import('unpdf/pdfjs')],
  unpdf2: [await import('unpdf2'), () => import('unpdf2/pdfjs')],
};
assert.ok(!existsSync(new URL('./node_modules/pdfjs-dist', import.meta.url)));

for (const [label, [unpdf, build]] of Object.entries(modules)) {
  const { getDocumentProxy, extractText, extractImages, definePDFJSModule } = unpdf;
  const quiet = { verbosity: 0 };
  const read1 = async (source) => (await extractText(source, { mergePages: true })).text;

  test(`${label}: options for one document`, async () => {
    for (const { name, text } of pdfs) {
      assert.ok(!has(await read1(await getDocumentProxy(read(name), quiet)), text), name);
      assert.ok(has(await read1(await getDocumentProxy(read(name), { ...quiet, ...cMaps })), text), name);
    }
  });

  test(`${label}: images are read as before`, async () => {
    const want = await extractImages(await getDocumentProxy(imagePdf(), quiet), 1);
    assert.equal(want.length, 1);
    assert.deepEqual(await extractImages(await getDocumentProxy(imagePdf(), { ...quiet, ...cMaps }), 1), want);
  });

  test(`${label}: once for the whole program`, async () => {
    definePDFJSModule(() => build().then(withCMaps));
    for (const { name, text } of pdfs) assert.ok(has(await read1(read(name)), text), name);
  });
}
