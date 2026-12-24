// Facts about Arsu and the site, used across pages.

/**
 * Where the site lives, ending in "/". Change it here, and only here, when it
 * moves (`public/` and the pages follow; so must SITE_DIR in site.yml).
 */
export const SITE_URL = 'https://amad3v.github.io/arsu/';

/** The path the site is served under, without its last "/": "/arsu", or "" at a domain's root. */
export const BASE_PATH = new URL(SITE_URL).pathname.replace(/\/$/, '');

/** The URL path of a file of `public/`, or of any path of the site: "/og.png" → "/arsu/og.png". */
export function sitePath(path: string): string {
  return `${BASE_PATH}${path}`;
}

/** The product the site documents, as structured data names it. */
export const APP_NAME = 'Arsu';

/**
 * Only a fallback: the build reads the latest release's version from GitHub
 * (see release.ts). Keep it roughly current for offline builds.
 */
export const APP_VERSION = '2.0.0';

export const REPO_URL = 'https://github.com/amad3v/arsu';
export const RELEASES_URL = `${REPO_URL}/releases/latest`;
export const ISSUES_URL = `${REPO_URL}/issues`;
export const AUR_URL = 'https://aur.archlinux.org/packages/arsu';
export const AUR_BIN_URL = 'https://aur.archlinux.org/packages/arsu-bin';
export const OBTAINIUM_URL =
  'https://apps.obtainium.imranr.dev/redirect?r=obtainium://app/%7B%22id%22%3A%22io.github.amad3v.arsu%22%2C%22url%22%3A%22https%3A%2F%2Fgithub.com%2Famad3v%2Farsu%22%2C%22author%22%3A%22amad3v%22%2C%22name%22%3A%22Arsu%22%7D';

/** The website's own repository, for the "Edit this page" link; null hides that link. */
export const WEBSITE_EDIT_URL: string | null = 'https://github.com/amad3v/arsu-docs/edit/main/';
