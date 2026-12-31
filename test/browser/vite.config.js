import { cpSync } from 'node:fs';
cpSync(new URL('../pdfs', import.meta.url), new URL('./public/pdfs', import.meta.url), { recursive: true });
export default {};
