// The home page's text, per language. A language without its own falls back
// to English as a whole, so the page never mixes two languages.

import type { Locale } from './config';

export interface HomeCopy {
  headline: string;
  lead: string;
  shotAlt: string;
  featuresTitle: string;
  features: { icon: string; title: string; body: string }[];
  platformsTitle: string;
  platforms: {
    icon: string;
    name: string;
    body: string;
    links: { label: string; href: string }[];
  }[];
  privacyTitle: string;
  privacy: string[];
  faqTitle: string;
  faq: { q: string; a: string }[];
}

const en: HomeCopy = {
  headline: 'Your two-factor codes, offline.',
  lead: 'Arsu keeps your two-factor accounts in an encrypted vault on your own device and shows their codes. No account, no cloud, no tracking: it never touches the network. For Linux and Android.',
  shotAlt:
    'Arsu showing a list of accounts, sorted into groups, with their current six-digit codes',
  featuresTitle: 'What it does',
  features: [
    {
      icon: 'i-ph-lock-key',
      title: 'An encrypted vault',
      body: 'Your accounts live in one file, encrypted with XChaCha20-Poly1305 under a key stretched from your master password with Argon2id. Without the password, the file is useless.',
    },
    {
      icon: 'i-ph-qr-code',
      title: 'Add accounts your way',
      body: 'Scan the QR code with the phone’s camera, paste a screenshot of it, open an otpauth:// link, or type the secret by hand.',
    },
    {
      icon: 'i-ph-arrows-clockwise',
      title: 'Sync without the internet',
      body: 'Pair your phones and computers once, then sync them directly over Bluetooth, or with an encrypted file you carry yourself.',
    },
    {
      icon: 'i-ph-folders',
      title: 'Quick to find',
      body: 'Sort your accounts into groups, or type to search, arrows to choose, Enter to copy. On the phone, one tap copies a code.',
    },
    {
      icon: 'i-ph-clipboard',
      title: 'Careful with the clipboard',
      body: 'Copied codes are cleared after a delay you choose, and kept out of clipboard history and keyboard suggestions.',
    },
    {
      icon: 'i-ph-swap',
      title: 'Bring your accounts along',
      body: 'Import Aegis and 2FAS backups, plain or encrypted. Export an encrypted Aegis backup whenever you like.',
    },
  ],
  platformsTitle: 'Get Arsu',
  platforms: [
    {
      icon: 'i-ph-linux-logo',
      name: 'Linux',
      body: 'Packages for Debian, Ubuntu, Fedora and openSUSE, and two AUR packages for Arch Linux. Every release is signed.',
      links: [
        { label: 'Install on Linux', href: '/docs/install/#linux' },
        { label: 'Releases on GitHub', href: 'https://github.com/amad3v/arsu/releases/latest' },
      ],
    },
    {
      icon: 'i-ph-android-logo',
      name: 'Android',
      body: 'Android 8.0 or later. Install the APK from the releases, or let Obtainium keep it up to date.',
      links: [
        { label: 'Install on Android', href: '/docs/install/#android' },
        { label: 'Get it with Obtainium', href: '/docs/install/#with-obtainium' },
      ],
    },
  ],
  privacyTitle: 'Private by design',
  privacy: [
    'Arsu makes no network connection, ever, and on Android it doesn’t even have the permission to: your data has nowhere to go.',
    'The secrets never leave the app’s Rust core. The interface only ever sees the codes.',
    'On Android the window can’t be captured in screenshots, recordings or the recent apps list.',
    'Free and open source under the MIT licence: read every line of it.',
  ],
  faqTitle: 'Questions',
  faq: [
    {
      q: 'What happens if I forget my master password?',
      a: 'Nobody can recover it, not even the developers: that is what keeps the vault safe. Keep your services’ recovery codes somewhere safe, and an encrypted backup of your accounts.',
    },
    {
      q: 'Does Arsu work with my bank, email or GitHub?',
      a: 'Arsu works with any service that offers an authenticator app as its second factor (TOTP or HOTP codes): the QR code they show you is all it needs.',
    },
    {
      q: 'Can I move my accounts from Aegis or 2FAS?',
      a: 'Yes. Export a backup from the other app and import it in Arsu; accounts you already have are skipped.',
    },
    {
      q: 'Is there an iPhone, Windows or macOS version?',
      a: 'Not for now: Arsu is built for Linux and Android.',
    },
  ],
};

const copies: Partial<Record<Locale, HomeCopy>> = { en };

export function homeCopy(locale: Locale): HomeCopy {
  return copies[locale] ?? en;
}
