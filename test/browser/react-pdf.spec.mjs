import { test, expect } from '@playwright/test';
import { pdfs, has, LATIN } from '../pdfs.mjs';

for (const { name, text } of pdfs) {
  test(name, async ({ page }, info) => {
    const errors = [], scripts = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('response', (r) => { if (/\.js$/.test(r.url())) scripts.push(r.url().split('/').pop().replace(/-[^-]{8}\.js$/, '')); });
    const layer = page.locator('.textLayer');

    await page.goto(`/?file=${name}&without`);
    await expect(layer).toContainText(LATIN);
    expect(has(await layer.innerText(), text)).toBe(false);

    scripts.length = 0;
    await page.goto(`/?file=${name}`);
    await expect(layer).toContainText(LATIN);
    expect(has(await layer.innerText(), text)).toBe(true);
    expect(errors).toEqual([]);
    // Only the files of that language are downloaded.
    const language = name.startsWith('zh') ? /ja|ko/ : name.startsWith('ja') ? /zh|ko/ : /zh|ja/;
    const data = scripts.filter((s) => /^(ja|ko|zh)/.test(s));
    expect(data.length).toBeGreaterThan(0);
    expect(data.filter((s) => language.test(s))).toEqual([]);
    await page.screenshot({ path: `out/${info.project.name}-${name}.png` });
  });
}
