/* eslint-disable @typescript-eslint/no-unnecessary-condition --
   While English is the only language, every comparison with the default
   language is constant; the code is written for when there are more. */
// The manual's pages, per language, in sidebar order.

import { getCollection } from 'astro:content';

import { DEFAULT_LOCALE, localePath } from '@i18n/config';

import type { Locale } from '@i18n/config';
import type { UiKey } from '@i18n/ui';
import type { CollectionEntry } from 'astro:content';

export type DocEntry = CollectionEntry<'docs'>;

export interface DocPage {
  /** The page's path without language, e.g. "install". */
  slug: string;
  entry: DocEntry;
  /** The page is the English one, standing in for a missing translation. */
  fallback: boolean;
}

export const SECTIONS = [
  { id: 'start', label: 'section.start' },
  { id: 'use', label: 'section.use' },
  { id: 'reference', label: 'section.reference' },
] as const satisfies readonly { id: DocEntry['data']['section']; label: UiKey }[];

function split(id: string): { locale: string; slug: string } {
  const [locale = '', ...rest] = id.split('/');
  return { locale, slug: rest.join('/') };
}

function sectionRank(entry: DocEntry): number {
  return SECTIONS.findIndex((section) => section.id === entry.data.section);
}

/**
 * Every page of the manual in `locale`, the English one standing in for each
 * page not translated yet, sorted by section then order.
 */
export async function docPages(locale: Locale): Promise<DocPage[]> {
  const entries = await getCollection('docs', (entry) => !entry.data.draft);
  const bySlug = new Map<string, DocPage>();
  for (const entry of entries) {
    const { locale: entryLocale, slug } = split(entry.id);
    if (entryLocale === DEFAULT_LOCALE && !bySlug.has(slug)) {
      bySlug.set(slug, { slug, entry, fallback: locale !== DEFAULT_LOCALE });
    }
  }
  for (const entry of entries) {
    const { locale: entryLocale, slug } = split(entry.id);
    if (entryLocale === locale && locale !== DEFAULT_LOCALE) {
      bySlug.set(slug, { slug, entry, fallback: false });
    }
  }
  return [...bySlug.values()].sort(
    (a, b) =>
      sectionRank(a.entry) - sectionRank(b.entry) || a.entry.data.order - b.entry.data.order,
  );
}

/** The URL of a manual page. */
export function docHref(locale: Locale, slug: string): string {
  return localePath(locale, `/docs/${slug}/`);
}
