# pdfjs-cmaps

Some Chinese, Japanese and Korean PDFs name a character map, such as `GBK-EUC-H` or `90ms-RKSJ-H`, instead of including it. PDF.js can only read their text if you give it the maps. Without them it drops that text and still reports success:

```
Total 12,800
```

The maps come with `pdfjs-dist` as a folder of 168 files, and you tell PDF.js where that folder is (`cMapUrl`). If that works for you, you do not need this package. It is for programs where the folder gets lost: bundled servers, single-file workers, Cloudflare Workers, Electron, browser apps. Here the maps are JavaScript modules, so your bundler takes them along.

```
npm install https://github.com/neconeco0306/pdfjs-cmaps/releases/download/v1.0.0/pdfjs-cmaps-1.0.0.tgz
```

## Use

**PDF.js** (`pdfjs-dist`)

```js
import { cMaps } from 'pdfjs-cmaps';

const pdf = await getDocument({ data, ...cMaps }).promise;
```

**unpdf**

```js
const pdf = await getDocumentProxy(data, cMaps);
const { text } = await extractText(pdf);
```

or once, for every call in the program:

```js
import { definePDFJSModule } from 'unpdf';
import { withCMaps } from 'pdfjs-cmaps';

definePDFJSModule(() => import('unpdf/pdfjs').then(withCMaps));
```

**pdf-parse 2**

```js
const parser = new PDFParse({ data, ...cMaps });
```

**react-pdf**

```jsx
<Document file={file} options={cMaps}>
```

`withCMaps(pdfjs)` returns the PDF.js module with a `getDocument()` that always has the maps, for libraries that accept the module but not its options.

## Size

About 1.6 MB in 8 files, 1.0 MB gzipped. A file is loaded the first time a PDF needs it. In a browser app with code splitting, a Japanese PDF loads only the Japanese files (up to 580 KB), and a PDF that needs no map loads none. In a single-file bundle all of them are included.

## Limits

- It does not add fonts. Text extraction works, but to *draw* a font that is not in the PDF, PDF.js still needs one from the system.
- It does not help with scanned pages, or with PDFs whose own tables are wrong or missing.
- pdf-parse 1 has no option for this.
- It is an ES module. `require()` works in Node.js versions that can load ES modules (20.19, 22.12 and newer).
- `standardFontDataUrl` and `wasmUrl` keep working. PDF.js then loads those files in the page instead of in its worker.

## Tested with

PDF.js 3.11, 4.10, 5.4, 5.5, 5.7, 6.5 and the development version of 7.0; unpdf 2 and 3; pdf-parse 2.4; react-pdf 11. Bundled into one file with esbuild and webpack and run in an empty folder, in workerd (Cloudflare Workers), as a standalone Next.js build, and with Vite in Chromium, Firefox and WebKit. Each of them reads 16 small PDFs, one per map, that lose their text without this package.

The maps are byte for byte those of `pdfjs-dist` 6.5.438. `node scripts/build.mjs <cmaps folder>` rebuilds them.

## License

The code is [MIT](LICENSE). The maps in `data/` are Adobe's, in the compact form made by PDF.js, under [their own license](LICENSE-CMAPS) (BSD-3-Clause).

This is not an official Mozilla or Adobe project. Most of the code was written with AI (Claude) and is checked by the tests above.
