import { definePDFJSModule, extractText } from 'unpdf';
import { withCMaps } from 'pdfjs-cmaps';

export default {
  async fetch(request) {
    if (new URL(request.url).pathname === '/with') definePDFJSModule(() => import('unpdf/pdfjs').then(withCMaps));
    else definePDFJSModule(() => import('unpdf/pdfjs'));
    const { text } = await extractText(new Uint8Array(await request.arrayBuffer()), { mergePages: true });
    return new Response(text);
  },
};
