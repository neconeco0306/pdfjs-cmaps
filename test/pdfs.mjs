import { readFileSync } from 'node:fs';
const dir = new URL('./pdfs/', import.meta.url);
const expected = JSON.parse(readFileSync(new URL('expected.json', dir), 'utf8'));
const squash = (s) => s.replace(/\s/g, '');

/** The 16 PDFs that name a character map, one map each. */
export const pdfs = Object.entries(expected).filter(([name]) => !/^(control|nonstandard)/.test(name))
  .map(([name, { text, encoding }]) => ({ name: name.replace(/(\.pdf)?$/, '.pdf'), text, encoding }));
export const read = (name) => new Uint8Array(readFileSync(new URL(name, dir)));
export const has = (got, text) => squash(got).includes(squash(text));
export const LATIN = 'Total 12,800';
export async function textOf(pdfjs, options) {
  const task = pdfjs.getDocument(options);
  try {
    const page = await (await task.promise).getPage(1);
    return (await page.getTextContent()).items.map((i) => i.str).join('');
  } finally {
    await task.destroy();
  }
}

/** A PDF with one 16x2 CCITT image: a black line over a white one. PDF.js 6 needs its WebAssembly decoder for it. */
export function imagePdf() {
  // Group 4: row 1 = horizontal(white 0, black 16), row 2 = V0-free white row = horizontal(white 16, black 0).
  const bits = '001' + '00110101' + '0000010111' + '001' + '101010' + '0000110111' + '000000000001000000000001';
  const data = Uint8Array.from(bits.padEnd(Math.ceil(bits.length / 8) * 8, '0').match(/.{8}/g), (b) => parseInt(b, 2));
  const page = 'q 160 0 0 20 20 20 cm /I Do Q';
  const stream = (dict, body) => `<<${dict}/Length ${body.length}>>\nstream\n${body}\nendstream`;
  const objects = [
    '<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Kids[3 0 R]/Count 1>>',
    '<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 60]/Contents 4 0 R/Resources<</XObject<</I 5 0 R>>>>>>',
    stream('', page),
    stream('/Type/XObject/Subtype/Image/Width 16/Height 2/BitsPerComponent 1/ColorSpace/DeviceGray/Filter/CCITTFaxDecode/DecodeParms<</K -1/Columns 16/Rows 2>>', String.fromCharCode(...data)),
  ];
  let out = '%PDF-1.5\n';
  const at = objects.map((o, i) => { const p = out.length; out += `${i + 1} 0 obj\n${o}\nendobj\n`; return p; });
  const xref = out.length;
  out += `xref\n0 6\n0000000000 65535 f \n${at.map((p) => `${String(p).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`;
  return Uint8Array.from(out, (c) => c.charCodeAt(0));
}
