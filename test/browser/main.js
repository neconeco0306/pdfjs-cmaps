import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/TextLayer.css';
import { cMaps } from 'pdfjs-cmaps';

pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();

const query = new URLSearchParams(location.search);
const options = query.has('without') ? undefined : cMaps;
createRoot(document.getElementById('root')).render(
  h(Document, { file: `/pdfs/${query.get('file')}`, options }, h(Page, { pageNumber: 1, renderAnnotationLayer: false })));
