/** Options for `getDocument()` of PDF.js. Spread them into your own options. */
export declare const cMaps: Readonly<{
  BinaryDataFactory: new (urls?: object) => {
    fetch(request: { kind: string; filename: string }): Promise<Uint8Array>;
  };
  CMapReaderFactory: new (options?: object) => {
    fetch(request: { name: string }): Promise<{ cMapData: Uint8Array; isCompressed: true; compressionType: 1 }>;
  };
  cMapPacked: true;
}>;

/** Returns the PDF.js module with a `getDocument()` that always has the character maps. */
export declare function withCMaps<T extends { getDocument: (...args: any[]) => any }>(pdfjs: T): T;
