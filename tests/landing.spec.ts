import { createHash } from 'node:crypto';
import { createReadStream, existsSync } from 'node:fs';
import { mkdir, stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { languages, translations, type Language } from '../src/translations';

const applicationUrl = 'https://power-comparison.ekadelambda.workers.dev';
const releaseDownloadUrl = 'https://github.com/ekade-lambda/power-comparison-landing/releases/latest/download/Power-Comparison-Studio-Setup-x64.exe';
const installerSize = 123149632;
const installerSha256 = '04177ABA1410324E3C1935FE03FA82F8D2CFA0468449200297DF22513695FCFA';

async function selectLanguage(page: Page, language: Language): Promise<void> {
  await page.locator('#language-trigger').click();
  await page.locator(`#language-menu [data-language="${language}"]`).click();
}

async function sha256(path: string): Promise<string> {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  return hash.digest('hex').toUpperCase();
}

test('serves the product and downloads the installer from GitHub Releases', async ({ page }) => {
  test.setTimeout(5 * 60 * 1000);
  const responses: number[] = [];
  const runtimeErrors: string[] = [];
  page.on('response', (response) => responses.push(response.status()));
  page.on('pageerror', (error) => runtimeErrors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') runtimeErrors.push(message.text());
  });
  await page.goto('/');
  await selectLanguage(page, 'es');

  await expect(page).toHaveTitle('Power Comparison Studio');
  await expect(page.locator('h1')).toContainText(translations.es.heroTitle);
  await expect(page.locator('.brand img').first()).toHaveAttribute('src', '/favicon.svg');
  await expect(page.locator('.product-shot-image')).toHaveAttribute('src', '/power-comparison-studio-real-app.png');
  await expect(page.locator('.product-shot-image')).toHaveAttribute('alt', translations.es.chartAlt);
  expect(await page.locator('img').evaluateAll((images) => images.every((image) => image.complete && image.naturalWidth > 0))).toBe(true);
  await expect(page.locator('#current-year')).toHaveText(String(new Date().getFullYear()));

  const applicationLink = page.locator('.hero-actions a').first();
  await expect(applicationLink).toHaveAttribute('href', applicationUrl);
  await expect(page.locator('.footer-links a').first()).toHaveAttribute('href', applicationUrl);
  await expect(page.locator('.footer-links a').nth(1)).toHaveAttribute('href', releaseDownloadUrl);
  await expect(page.locator('.cta-actions a').nth(1)).toHaveAttribute('href', releaseDownloadUrl);
  const [popup] = await Promise.all([page.waitForEvent('popup'), applicationLink.click()]);
  await expect(popup).toHaveURL(applicationUrl);
  await popup.close();

  const downloadLink = page.locator('.hero-actions a').nth(1);
  await expect(downloadLink).toHaveAttribute('href', releaseDownloadUrl);
  await expect(downloadLink).not.toHaveAttribute('download', /.*/);
  expect(existsSync(resolve(process.cwd(), 'dist', 'downloads', 'Power-Comparison-Studio-Setup-x64.exe'))).toBe(false);
  const downloadPromise = page.waitForEvent('download');
  await downloadLink.click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('Power-Comparison-Studio-Setup-x64.exe');
  const downloadedFile = await download.path();
  expect(downloadedFile).not.toBeNull();
  expect((await stat(downloadedFile!)).size).toBe(installerSize);
  expect(await sha256(downloadedFile!)).toBe(installerSha256);

  expect(responses.every((status) => status < 400)).toBe(true);
  expect(runtimeErrors).toEqual([]);
});

test('translates all page copy and metadata into all 19 supported languages', async ({ page }) => {
  await page.goto('/');

  for (const { code } of languages) {
    await selectLanguage(page, code);
    await expect(page.locator('html')).toHaveAttribute('lang', code);
    await expect(page.locator('html')).toHaveAttribute('dir', ['ar', 'ur', 'fa'].includes(code) ? 'rtl' : 'ltr');
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', translations[code].metaDescription);

    const localizedElements = await page.locator('[data-i18n]').evaluateAll((elements) => elements.map((element) => {
      const htmlElement = element as HTMLElement;
      const key = htmlElement.dataset.i18n;
      const textElement = htmlElement.matches('.button') ? htmlElement.querySelector(':scope > span') : null;
      return { key, text: (textElement ?? htmlElement).textContent?.trim() };
    }));

    for (const { key, text } of localizedElements) {
      expect(key).toBeTruthy();
      expect(text).toBe(translations[code][key as keyof (typeof translations)[typeof code]]);
      expect(text).not.toMatch(/translation missing|translation unavailable/i);
    }

    const localizedAttributes = await page.locator('[data-i18n-attr]').evaluateAll((elements) => elements.map((element) => {
      const htmlElement = element as HTMLElement;
      const [attribute, key] = (htmlElement.dataset.i18nAttr ?? '').split(':');
      return { key, value: htmlElement.getAttribute(attribute) };
    }));
    for (const { key, value } of localizedAttributes) {
      expect(value).toBe(translations[code][key as keyof (typeof translations)[typeof code]]);
    }
  }
});

test('handles RTL languages, mobile widths, and keyboard focus without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');

  for (const { code } of languages) {
    await selectLanguage(page, code);
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
    }));
    expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport + 1);
  }

  await selectLanguage(page, 'ar');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await page.reload();
  await page.keyboard.press('Tab');
  await expect(page.locator('.skip-link')).toBeFocused();
  expect(await page.locator('.skip-link').evaluate((element) => getComputedStyle(element).outlineStyle)).toBe('solid');

  await page.locator('#language-trigger').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#language-menu [data-language="es"]')).toBeFocused();
  await page.keyboard.press('End');
  await expect(page.locator('#language-menu [data-language="fa"]')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('lang', 'fa');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
});

test('respects and remembers system and manual theme and language preferences', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  await page.locator('#theme-toggle').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await selectLanguage(page, 'fr');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  await expect(page.locator('h1')).toContainText(translations.fr.heroTitle);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await page.locator('html').evaluate((element) => getComputedStyle(element).scrollBehavior)).toBe('auto');
});

test('captures the requested desktop, mobile, language, theme, feature, and footer views', async ({ page }) => {
  const screenshots = resolve(process.cwd(), 'artifacts', 'screenshots');
  await mkdir(screenshots, { recursive: true });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
  await page.goto('/');
  await selectLanguage(page, 'es');
  await page.screenshot({ path: resolve(screenshots, 'hero-light.png') });

  await page.locator('#theme-toggle').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('h1')).toHaveCSS('color', 'rgb(238, 241, 247)');
  await expect(page.locator('.product-shot-image')).toBeVisible();
  await page.screenshot({ path: resolve(screenshots, 'hero-dark.png') });
  await page.locator('#theme-toggle').click();

  await page.locator('#features').scrollIntoViewIfNeeded();
  await page.locator('#features').screenshot({ path: resolve(screenshots, 'features.png') });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: resolve(screenshots, 'desktop-full.png'), fullPage: true });

  await page.locator('#language-trigger').click();
  await page.screenshot({ path: resolve(screenshots, 'language-menu.png') });
  await page.locator('#language-menu [data-language="ar"]').click();
  await page.screenshot({ path: resolve(screenshots, 'arabic-rtl.png'), fullPage: true });
  await page.locator('.site-footer').screenshot({ path: resolve(screenshots, 'footer.png') });

  await page.setViewportSize({ width: 390, height: 844 });
  await selectLanguage(page, 'es');
  await page.evaluate(() => {
    window.scrollTo(0, 0);
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  });
  await expect(page.evaluate(() => window.scrollY)).resolves.toBe(0);
  await expect(page.locator('.skip-link')).not.toBeFocused();
  await page.screenshot({ path: resolve(screenshots, 'mobile-full.png'), fullPage: true });
});