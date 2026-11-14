// The site's navigation, built once per page for the header, the sidebar and
// the phone menu.

import { localePath } from '@i18n/config';
import { useTranslations } from '@i18n/ui';

import { docHref, docPages, SECTIONS } from './docs';

import type { NavGroup, NavLink } from '@cpt/MobileNav';
import type { Locale } from '@i18n/config';

export interface SiteNav {
  top: NavLink[];
  groups: NavGroup[];
}

/** Normalises a path to end in "/", as every URL of the site does. */
function withSlash(path: string): string {
  return path.endsWith('/') ? path : `${path}/`;
}

export async function siteNav(locale: Locale, currentPath: string): Promise<SiteNav> {
  const t = useTranslations(locale);
  const here = withSlash(currentPath);
  const link = (href: string, label: string): NavLink => ({ href, label, current: href === here });
  const pages = await docPages(locale);

  return {
    top: [
      link(localePath(locale, '/'), t('nav.home')),
      link(localePath(locale, '/docs/'), t('nav.docs')),
      link(docHref(locale, 'install'), t('nav.download')),
    ],
    groups: SECTIONS.map((section) => ({
      label: t(section.label),
      links: pages
        .filter((page) => page.entry.data.section === section.id)
        .map((page) => link(docHref(locale, page.slug), page.entry.data.title)),
    })).filter((group) => group.links.length > 0),
  };
}
