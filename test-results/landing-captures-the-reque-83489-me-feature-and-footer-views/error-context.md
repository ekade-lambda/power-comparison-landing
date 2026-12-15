# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: landing.spec.ts >> captures the requested desktop, mobile, language, theme, feature, and footer views
- Location: tests\landing.spec.ts:150:1

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.click: Target page, context or browser has been closed
```

# Test source

```ts
  1   | import { createHash } from 'node:crypto';
  2   | import { createReadStream, existsSync } from 'node:fs';
  3   | import { mkdir, stat } from 'node:fs/promises';
  4   | import { resolve } from 'node:path';
  5   | import { expect, test, type Page } from '@playwright/test';
  6   | import { languages, translations, type Language } from '../src/translations';
  7   | 
  8   | const applicationUrl = 'https://power-comparison.ekadelambda.workers.dev';
  9   | const releaseDownloadUrl = 'https://github.com/ekade-lambda/power-comparison-landing/releases/latest/download/Power-Comparison-Studio-Setup-x64.exe';
  10  | const installerSize = 123149632;
  11  | const installerSha256 = '04177ABA1410324E3C1935FE03FA82F8D2CFA0468449200297DF22513695FCFA';
  12  | 
  13  | async function selectLanguage(page: Page, language: Language): Promise<void> {
  14  |   await page.locator('#language-trigger').click();
> 15  |   await page.locator(`#language-menu [data-language="${language}"]`).click();
      |                                                                      ^ Error: locator.click: Target page, context or browser has been closed
  16  | }
  17  | 
  18  | async function sha256(path: string): Promise<string> {
  19  |   const hash = createHash('sha256');
  20  |   for await (const chunk of createReadStream(path)) hash.update(chunk);
  21  |   return hash.digest('hex').toUpperCase();
  22  | }
  23  | 
  24  | test('serves the product and downloads the installer from GitHub Releases', async ({ page }) => {
  25  |   test.setTimeout(5 * 60 * 1000);
  26  |   const responses: number[] = [];
  27  |   const runtimeErrors: string[] = [];
  28  |   page.on('response', (response) => responses.push(response.status()));
  29  |   page.on('pageerror', (error) => runtimeErrors.push(error.message));
  30  |   page.on('console', (message) => {
  31  |     if (message.type() === 'error') runtimeErrors.push(message.text());
  32  |   });
  33  |   await page.goto('/');
  34  |   await selectLanguage(page, 'es');
  35  | 
  36  |   await expect(page).toHaveTitle('Power Comparison Studio');
  37  |   await expect(page.locator('h1')).toContainText(translations.es.heroTitle);
  38  |   await expect(page.locator('.brand img').first()).toHaveAttribute('src', '/favicon.svg');
  39  |   await expect(page.locator('.product-shot-image')).toHaveAttribute('src', '/power-comparison-studio-real-app.png');
  40  |   await expect(page.locator('.product-shot-image')).toHaveAttribute('alt', translations.es.chartAlt);
  41  |   expect(await page.locator('img').evaluateAll((images) => images.every((image) => image.complete && image.naturalWidth > 0))).toBe(true);
  42  |   await expect(page.locator('#current-year')).toHaveText(String(new Date().getFullYear()));
  43  | 
  44  |   const applicationLink = page.locator('.hero-actions a').first();
  45  |   await expect(applicationLink).toHaveAttribute('href', applicationUrl);
  46  |   await expect(page.locator('.footer-links a').first()).toHaveAttribute('href', applicationUrl);
  47  |   await expect(page.locator('.footer-links a').nth(1)).toHaveAttribute('href', releaseDownloadUrl);
  48  |   await expect(page.locator('.cta-actions a').nth(1)).toHaveAttribute('href', releaseDownloadUrl);
  49  |   const [popup] = await Promise.all([page.waitForEvent('popup'), applicationLink.click()]);
  50  |   await expect(popup).toHaveURL(applicationUrl);
  51  |   await popup.close();
  52  | 
  53  |   const downloadLink = page.locator('.hero-actions a').nth(1);
  54  |   await expect(downloadLink).toHaveAttribute('href', releaseDownloadUrl);
  55  |   await expect(downloadLink).not.toHaveAttribute('download', /.*/);
  56  |   expect(existsSync(resolve(process.cwd(), 'dist', 'downloads', 'Power-Comparison-Studio-Setup-x64.exe'))).toBe(false);
  57  |   const downloadPromise = page.waitForEvent('download');
  58  |   await downloadLink.click();
  59  |   const download = await downloadPromise;
  60  |   expect(download.suggestedFilename()).toBe('Power-Comparison-Studio-Setup-x64.exe');
  61  |   const downloadedFile = await download.path();
  62  |   expect(downloadedFile).not.toBeNull();
  63  |   expect((await stat(downloadedFile!)).size).toBe(installerSize);
  64  |   expect(await sha256(downloadedFile!)).toBe(installerSha256);
  65  | 
  66  |   expect(responses.every((status) => status < 400)).toBe(true);
  67  |   expect(runtimeErrors).toEqual([]);
  68  | });
  69  | 
  70  | test('translates all page copy and metadata into all 19 supported languages', async ({ page }) => {
  71  |   await page.goto('/');
  72  | 
  73  |   for (const { code } of languages) {
  74  |     await selectLanguage(page, code);
  75  |     await expect(page.locator('html')).toHaveAttribute('lang', code);
  76  |     await expect(page.locator('html')).toHaveAttribute('dir', ['ar', 'ur', 'fa'].includes(code) ? 'rtl' : 'ltr');
  77  |     await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', translations[code].metaDescription);
  78  | 
  79  |     const localizedElements = await page.locator('[data-i18n]').evaluateAll((elements) => elements.map((element) => {
  80  |       const htmlElement = element as HTMLElement;
  81  |       const key = htmlElement.dataset.i18n;
  82  |       const textElement = htmlElement.matches('.button') ? htmlElement.querySelector(':scope > span') : null;
  83  |       return { key, text: (textElement ?? htmlElement).textContent?.trim() };
  84  |     }));
  85  | 
  86  |     for (const { key, text } of localizedElements) {
  87  |       expect(key).toBeTruthy();
  88  |       expect(text).toBe(translations[code][key as keyof (typeof translations)[typeof code]]);
  89  |       expect(text).not.toMatch(/translation missing|translation unavailable/i);
  90  |     }
  91  | 
  92  |     const localizedAttributes = await page.locator('[data-i18n-attr]').evaluateAll((elements) => elements.map((element) => {
  93  |       const htmlElement = element as HTMLElement;
  94  |       const [attribute, key] = (htmlElement.dataset.i18nAttr ?? '').split(':');
  95  |       return { key, value: htmlElement.getAttribute(attribute) };
  96  |     }));
  97  |     for (const { key, value } of localizedAttributes) {
  98  |       expect(value).toBe(translations[code][key as keyof (typeof translations)[typeof code]]);
  99  |     }
  100 |   }
  101 | });
  102 | 
  103 | test('handles RTL languages, mobile widths, and keyboard focus without horizontal overflow', async ({ page }) => {
  104 |   await page.setViewportSize({ width: 375, height: 812 });
  105 |   await page.goto('/');
  106 | 
  107 |   for (const { code } of languages) {
  108 |     await selectLanguage(page, code);
  109 |     const dimensions = await page.evaluate(() => ({
  110 |       viewport: document.documentElement.clientWidth,
  111 |       document: document.documentElement.scrollWidth,
  112 |     }));
  113 |     expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport + 1);
  114 |   }
  115 | 
```