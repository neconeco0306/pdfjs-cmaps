import { readFileSync } from 'node:fs';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import * as worker from 'pdfjs-dist/legacy/build/pdf.worker.mjs';
import { cMaps } from 'pdfjs-cmaps';

globalThis.pdfjsWorker = worker; // the documented way to run PDF.js without a separate worker file
async function main() {
  const doc = await pdfjs.getDocument({ data: new Uint8Array(readFileSync(process.argv[2])), verbosity: 0, ...cMaps }).promise;
  const page = await doc.getPage(1);
  console.log((await page.getTextContent()).items.map((i) => i.str).join(''));
}
main().catch((e) => { console.error(e); process.exit(1); });
