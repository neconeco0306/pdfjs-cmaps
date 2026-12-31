import * as pdfjs from 'pdfjs-dist';
import { PDFParse } from 'pdf-parse';
import { cMaps, withCMaps } from 'pdfjs-cmaps';

const data = new Uint8Array();
export const a: Promise<number> = pdfjs.getDocument({ data, ...cMaps }).promise.then((d) => d.numPages);
export const b: string = withCMaps(pdfjs).version;
export const c = withCMaps(pdfjs).getDocument({ data }).promise.then((d) => d.numPages.toFixed());
export const d = new PDFParse({ data, ...cMaps });
// @ts-expect-error not a PDF.js module
withCMaps({});
