import names from './data/names.js';

// Written out one by one so that every bundler can see and include the files.
const load = {
  'ja': () => import('./data/ja.js'),
  'ja-unicode': () => import('./data/ja-unicode.js'),
  'ko': () => import('./data/ko.js'),
  'ko-unicode': () => import('./data/ko-unicode.js'),
  'zh-cn': () => import('./data/zh-cn.js'),
  'zh-cn-unicode': () => import('./data/zh-cn-unicode.js'),
  'zh-tw': () => import('./data/zh-tw.js'),
  'zh-tw-unicode': () => import('./data/zh-tw-unicode.js'),
};

const groupOf = new Map(Object.entries(names).flatMap(([group, list]) => list.split(' ').map((name) => [name, group])));

async function readCMap(name) {
  const group = groupOf.get(name);
  if (!group) throw new Error(`pdfjs-cmaps has no character map named ${name}`);
  const { default: maps } = await load[group]();
  // A new array every time: PDF.js may transfer it to its worker.
  return Uint8Array.from(atob(maps[name]), (c) => c.charCodeAt(0));
}

// PDF.js 7 expects Brotli data. This is a valid Brotli stream (RFC 7932) with one uncompressed block,
// so no compressor is needed. All maps are smaller than the 65536 bytes that fit in such a header.
function toBrotli(data) {
  const { length } = data;
  const header = ((length - 1) << 4) | (1 << 20);
  const out = new Uint8Array(length + 4);
  out.set([header, header >> 8, header >> 16]);
  out.set(data, 3);
  out[length + 3] = 3;
  return out;
}

// The same test that PDF.js uses to choose between fetch and the file system.
const isNode = typeof process === 'object' && String(process) === '[object process]' && !process.versions.nw &&
  !(process.versions.electron && process.type && process.type !== 'browser');

async function readFile(url) {
  if (isNode) return new Uint8Array(await process.getBuiltinModule('fs/promises').readFile(url));
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
  return new Uint8Array(await response.arrayBuffer());
}

/** For PDF.js 5.6 and newer. */
class BinaryDataFactory {
  constructor(urls) {
    this.urls = { __proto__: null, ...urls };
  }

  async fetch({ kind, filename }) {
    if (kind === 'cMapUrl') {
      const [, name, brotli] = /^(.*?)(?:\.bcmap(\.br)?)?$/.exec(filename);
      const data = await readCMap(name);
      return brotli ? toBrotli(data) : data;
    }

    // Fonts, image decoders and color profiles: what PDF.js does without this package.
    const base = this.urls[kind];
    if (!base) {
      // unpdf keeps its image decoders here instead of behind a URL.
      const decoder = kind === 'wasmUrl' && globalThis[Symbol.for('unpdf.loadImageDecoder')];
      if (decoder) return decoder(filename);
      throw new Error(`Ensure that the \`${kind}\` API parameter is provided.`);
    }
    try {
      return await readFile(base + filename);
    } catch (cause) {
      throw new Error(`Unable to load ${kind} data at: ${base}${filename}`, { cause });
    }
  }
}

/** For PDF.js before 5.6. */
class CMapReaderFactory {
  async fetch({ name }) {
    // PDF.js 4 and newer reads isCompressed, older versions read compressionType.
    return { cMapData: await readCMap(name), isCompressed: true, compressionType: 1 };
  }
}

export const cMaps = Object.freeze({ BinaryDataFactory, CMapReaderFactory, cMapPacked: true });

export function withCMaps(pdfjs) {
  return {
    ...pdfjs,
    getDocument(source) {
      if (typeof source === 'string' || source instanceof URL) source = { url: source };
      else if (source instanceof ArrayBuffer || ArrayBuffer.isView(source)) source = { data: source };
      return pdfjs.getDocument({ ...cMaps, ...source, cMapPacked: true });
    },
  };
}
