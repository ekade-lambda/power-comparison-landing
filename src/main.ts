import { languages, rtlLanguages, translations, type Language } from './translations';
import './styles.css';

const LANGUAGE_STORAGE_KEY = 'pcs-landing-language';
const THEME_STORAGE_KEY = 'pcs-landing-theme';
const languageTrigger = document.querySelector<HTMLButtonElement>('#language-trigger')!;
const languageMenu = document.querySelector<HTMLDivElement>('#language-menu')!;
const themeToggle = document.querySelector<HTMLButtonElement>('#theme-toggle')!;
const currentLanguageLabel = document.querySelector<HTMLElement>('#current-language')!;
const themeMedia = window.matchMedia('(prefers-color-scheme: dark)');

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // The page still works when storage is disabled.
  }
}

function languageFromBrowser(): Language {
  for (const browserLanguage of navigator.languages?.length ? navigator.languages : [navigator.language]) {
    const normalized = browserLanguage.toLowerCase();
    if (normalized.startsWith('zh')) return 'zh-CN';
    const match = languages.find(({ code }) => code.toLowerCase() === normalized || code.toLowerCase() === normalized.split('-')[0]);
    if (match) return match.code;
  }
  return 'es';
}

function storedLanguage(): Language | null {
  const savedLanguage = readStorage(LANGUAGE_STORAGE_KEY);
  return languages.find(({ code }) => code === savedLanguage)?.code ?? null;
}

function setLanguage(language: Language, persist = true): void {
  const copy = translations[language];
  document.documentElement.lang = language;
  document.documentElement.dir = rtlLanguages.has(language) ? 'rtl' : 'ltr';
  document.title = 'Power Comparison Studio';

  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((element) => {
    const key = element.dataset.i18n as keyof typeof copy;
    const textTarget = element.matches('.button') ? element.querySelector<HTMLElement>(':scope > span') : null;
    (textTarget ?? element).textContent = copy[key];
  });

  document.querySelectorAll<HTMLElement>('[data-i18n-attr]').forEach((element) => {
    const [attribute, key] = (element.dataset.i18nAttr ?? '').split(':') as [string, keyof typeof copy];
    if (attribute && key in copy) element.setAttribute(attribute, copy[key]);
  });

  document.querySelectorAll<HTMLMetaElement>('meta[name="description"], meta[property="og:description"], meta[name="twitter:description"]').forEach((meta) => {
    meta.content = copy.metaDescription;
  });

  const languageOption = languages.find(({ code }) => code === language)!;
  currentLanguageLabel.textContent = languageOption.name;
  languageMenu.querySelectorAll<HTMLButtonElement>('[data-language]').forEach((button) => {
    if (button.dataset.language === languageOption.code) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  });

  themeToggle.setAttribute('aria-label', document.documentElement.dataset.theme === 'dark' ? copy.themeToLight : copy.themeToDark);
  if (persist) writeStorage(LANGUAGE_STORAGE_KEY, language);
}

function setTheme(theme: 'light' | 'dark', persist = true): void {
  document.documentElement.dataset.theme = theme;
  document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0b0d12' : '#eef1f6');
  const language = (document.documentElement.lang || 'es') as Language;
  themeToggle.setAttribute('aria-label', theme === 'dark' ? translations[language].themeToLight : translations[language].themeToDark);
  if (persist) writeStorage(THEME_STORAGE_KEY, theme);
}

function closeLanguageMenu(returnFocus = false): void {
  languageMenu.hidden = true;
  languageTrigger.setAttribute('aria-expanded', 'false');
  if (returnFocus) languageTrigger.focus();
}

languages.forEach(({ code, name }) => {
  const option = document.createElement('button');
  option.className = 'language-option';
  option.type = 'button';
  option.dataset.language = code;
  option.lang = code;
  option.textContent = name;
  option.addEventListener('click', () => {
    setLanguage(code);
    closeLanguageMenu();
    languageTrigger.focus();
  });
  languageMenu.append(option);
});

languageTrigger.addEventListener('click', () => {
  const opening = languageMenu.hidden;
  languageMenu.hidden = !opening;
  languageTrigger.setAttribute('aria-expanded', String(opening));
  if (opening) languageMenu.querySelector<HTMLButtonElement>('[data-language]')?.focus();
});

document.addEventListener('click', (event) => {
  if (!languageMenu.hidden && event.target instanceof Node && !event.target.parentElement?.closest('.language-picker')) closeLanguageMenu();
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !languageMenu.hidden) {
    closeLanguageMenu(true);
    return;
  }

  if (languageMenu.hidden || !languageMenu.contains(document.activeElement) || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
  const options = [...languageMenu.querySelectorAll<HTMLButtonElement>('[data-language]')];
  const currentIndex = options.indexOf(document.activeElement as HTMLButtonElement);
  const nextIndex = event.key === 'Home'
    ? 0
    : event.key === 'End'
      ? options.length - 1
      : (currentIndex + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length;
  event.preventDefault();
  options[nextIndex]?.focus();
});

themeToggle.addEventListener('click', () => {
  setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
});

themeMedia.addEventListener('change', (event) => {
  if (!readStorage(THEME_STORAGE_KEY)) setTheme(event.matches ? 'dark' : 'light', false);
});

document.querySelector<HTMLElement>('#current-year')!.textContent = String(new Date().getFullYear());
setLanguage(storedLanguage() ?? languageFromBrowser(), false);