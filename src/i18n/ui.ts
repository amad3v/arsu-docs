// The interface's strings, per language. English is complete by definition;
// another language may leave any string out, and gets the English one.

import { DEFAULT_LOCALE } from './config';

import type { Locale } from './config';

const en = {
  'site.name': 'Arsu',
  'site.tagline': 'Offline two-factor authenticator for Linux and Android',
  'site.description':
    // Search results show about 160 characters of it: keep it under that.
    'Free, open-source TOTP/HOTP authenticator for Linux and Android. Your two-factor codes stay in an encrypted vault on your device: no account, no cloud.',

  'nav.home': 'Home',
  'nav.docs': 'Manual',
  'nav.download': 'Download',
  'nav.github': 'Source code on GitHub',
  'nav.menu': 'Menu',
  'nav.close': 'Close the menu',
  'nav.skip': 'Skip to the content',
  'nav.onThisPage': 'On this page',
  'nav.previous': 'Previous',
  'nav.next': 'Next',
  'nav.language': 'Language',
  'nav.editPage': 'Edit this page',
  'nav.newTab': '(opens in a new tab)',

  'theme.label': 'Theme',
  'theme.system': 'System',
  'theme.light': 'Light',
  'theme.dark': 'Dark',

  'section.start': 'Getting started',
  'section.use': 'Using Arsu',
  'section.reference': 'Reference',

  'shot.phone': 'On Android',
  'shot.desktop': 'On Linux',

  'docs.indexTitle': 'The Arsu manual',
  'docs.indexLead': 'Everything Arsu does, and how: from installing it to syncing your devices.',
  'docs.untranslated': 'This page is not translated yet; here it is in English.',

  'home.cta.download': 'Download Arsu',
  'home.cta.manual': 'Read the manual',
  'home.free': 'Free and open source, MIT licence.',

  'footer.license': 'Arsu is free software under the MIT licence.',
  'footer.privacy': 'This site sets no cookies and tracks nobody.',

  'zoom.label': 'Screenshot, full size',
  'zoom.close': 'Close',
  'zoom.open': 'Show it full size',

  'notFound.title': 'Page not found',
  'notFound.body': 'There is no page at this address. It may have moved.',
  'notFound.back': 'Go to the home page',
} as const;

export type UiKey = keyof typeof en;

const dictionaries: Partial<Record<Locale, Partial<Record<UiKey, string>>>> = { en };

/** The strings of `locale`, falling back to English for any it lacks. */
export function useTranslations(locale: Locale): (key: UiKey) => string {
  const dictionary = dictionaries[locale] ?? {};
  return (key) => dictionary[key] ?? en[key];
}

export { DEFAULT_LOCALE };
