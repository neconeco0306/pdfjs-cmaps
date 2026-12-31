import { extractText, getDocumentProxy } from 'unpdf';
import { cMaps } from 'pdfjs-cmaps';

export async function POST(request) {
  const pdf = await getDocumentProxy(new Uint8Array(await request.arrayBuffer()), cMaps);
  return Response.json(await extractText(pdf, { mergePages: true }));
}
