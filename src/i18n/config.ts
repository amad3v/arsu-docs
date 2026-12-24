/* eslint-disable @typescript-eslint/no-unnecessary-condition, @typescript-eslint/restrict-template-expressions --
   While English is the only language, every comparison with the default
   language is constant; the code is written for when there are more. */
// The languages of the site. English is the only one for now; adding one is:
//   1. an entry here,
//   2. its interface strings in ./ui.ts,
//   3. its pages under src/content/docs/<code>/ (a page not yet translated
//      shows the English one, with a note saying so).
// Routes, the sitemap and hreflang links follow from this list. (A language
// menu in the header is still to add, once there is a second language.)

import { BASE_PATH, sitePath } from '../lib/site';

export interface LocaleInfo {
  /** The language's own name, for the language menu. */
  label: string;
  /** The <html lang> and hreflang value. */
  hreflang: string;
  dir: 'ltr' | 'rtl';
  /** Open Graph's locale, e.g. en_US. */
  ogLocale: string;
}

export const LOCALES = {
  en: { label: 'English', hreflang: 'en', dir: 'ltr', ogLocale: 'en_US' },
} as const satisfies Record<string, LocaleInfo>;

export type Locale = keyof typeof LOCALES;

export const DEFAULT_LOCALE: Locale = 'en';

export const LOCALE_CODES = Object.keys(LOCALES) as Locale[];

/** The languages served under a prefix: every one but the default. */
export const PREFIXED_LOCALES = LOCALE_CODES.filter((code) => code !== DEFAULT_LOCALE);

export function isLocale(value: string | undefined): value is Locale {
  return value !== undefined && value in LOCALES;
}

/**
 * The URL of `path` (starting and ending with "/") in `locale`: the default
 * language at the site's root, the others under their code.
 */
export function localePath(locale: Locale, path: string): string {
  return sitePath(locale === DEFAULT_LOCALE ? path : `/${locale}${path}`);
}

/** The language of a page, from its URL path. */
export function localeOf(pathname: string): Locale {
  const first = pathname.slice(BASE_PATH.length).split('/')[1];
  return isLocale(first) ? first : DEFAULT_LOCALE;
}

/** A page's URL path without the site's base and its language, for `localePath`. */
export function stripLocale(pathname: string): string {
  const path = pathname.slice(BASE_PATH.length);
  const [, first, ...rest] = path.split('/');
  return isLocale(first) && first !== DEFAULT_LOCALE ? `/${rest.join('/')}` : path;
}
