// The data and the factories, without PDF.js. CMAPS points to the cmaps folder of a pdfjs-dist with .bcmap files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliDecompressSync } from 'node:zlib';
import { cMaps, withCMaps } from 'pdfjs-cmaps';

const dir = process.env.CMAPS || fileURLToPath(new URL('./node_modules/pdfjs65/cmaps/', import.meta.url));
const files = readdirSync(dir).filter((f) => f.endsWith('.bcmap'));
const factory = new cMaps.BinaryDataFactory({});

test('every map is byte for byte the one in pdfjs-dist, in all three forms', async () => {
  assert.ok(files.length >= 168, String(files.length));
  const old = new cMaps.CMapReaderFactory({ baseUrl: null, isCompressed: true });
  for (const file of files) {
    const want = readFileSync(join(dir, file));
    const name = file.slice(0, -6);
    assert.deepEqual(Buffer.from(await factory.fetch({ kind: 'cMapUrl', filename: file })), want, file);
    assert.deepEqual(brotliDecompressSync(await factory.fetch({ kind: 'cMapUrl', filename: `${file}.br` })), want, file);
    const { cMapData, isCompressed, compressionType } = await old.fetch({ name });
    assert.deepEqual(Buffer.from(cMapData), want, file);
    assert.deepEqual([isCompressed, compressionType], [true, 1]);
  }
});

test('every call returns its own array', async () => {
  const get = () => factory.fetch({ kind: 'cMapUrl', filename: 'H.bcmap' });
  const first = await get();
  structuredClone(first, { transfer: [first.buffer] });
  assert.equal(first.length, 0);
  assert.equal((await get()).length, 553);
});

test('names that are not maps are refused', async () => {
  const old = new cMaps.CMapReaderFactory();
  for (const name of ['', 'nope', '__proto__', 'constructor', 'toString', '../package.json', 'H/../V', 'H.bcmap.br.bcmap', 'x'.repeat(1e6), '.bcmap'.repeat(1e5)]) {
    await assert.rejects(old.fetch({ name }), /has no character map/);
    await assert.rejects(factory.fetch({ kind: 'cMapUrl', filename: `${name}.bcmap` }), /has no character map/);
  }
});

test('other files are still read from the URLs of the user', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'pdfjs-cmaps-')) + sep;
  writeFileSync(join(folder, 'a.pfb'), 'font');
  const f = new cMaps.BinaryDataFactory({ standardFontDataUrl: folder, cMapUrl: null, wasmUrl: null });
  assert.equal(Buffer.from(await f.fetch({ kind: 'standardFontDataUrl', filename: 'a.pfb' })).toString(), 'font');
  await assert.rejects(f.fetch({ kind: 'standardFontDataUrl', filename: 'b.pfb' }), /Unable to load standardFontDataUrl data at: .*b\.pfb/);
  await assert.rejects(f.fetch({ kind: 'wasmUrl', filename: 'jbig2.wasm' }), /`wasmUrl` API parameter/);
  await assert.rejects(f.fetch({ kind: 'constructor', filename: 'x' }), /API parameter|Unable to load/);
});

test('withCMaps accepts what getDocument accepts, and leaves the module alone', () => {
  const pdfjs = Object.freeze({ version: '1', getDocument: (o) => o });
  const wrapped = withCMaps(pdfjs);
  assert.equal(wrapped.version, '1');
  const data = new Uint8Array(3), url = new URL('https://example.com/a.pdf');
  assert.equal(wrapped.getDocument('a.pdf').url, 'a.pdf');
  assert.equal(wrapped.getDocument(url).url, url);
  assert.equal(wrapped.getDocument(data).data, data);
  assert.equal(wrapped.getDocument(data.buffer).data, data.buffer);
  const options = { data, password: 'x', cMapPacked: false };
  const got = wrapped.getDocument(options);
  assert.deepEqual([got.data, got.password, got.cMapPacked, got.BinaryDataFactory], [data, 'x', true, cMaps.BinaryDataFactory]);
  assert.deepEqual(Object.keys(options), ['data', 'password', 'cMapPacked']);
  class Own {}
  assert.equal(wrapped.getDocument({ data, BinaryDataFactory: Own }).BinaryDataFactory, Own);
});
