// Runs on every page as it is prerendered (build time; nothing runs in the
// browser): links to other sites open in a new tab, and say so to screen
// readers. Links within the site are left alone.

import { defineMiddleware } from 'astro:middleware';

import { DEFAULT_LOCALE, isLocale } from '@i18n/config';
import { useTranslations } from '@i18n/ui';
import { SITE_URL } from '@lib/site';

const SITE_HOST = new URL(SITE_URL).host;

/** An <a> tag whose href is an absolute http(s) URL. */
const EXTERNAL_LINK = /<a\b([^>]*?)\shref="(https?:\/\/[^"]+)"([^>]*)>/g;

function isExternal(href: string): boolean {
  try {
    return new URL(href).host !== SITE_HOST;
  } catch {
    return false;
  }
}

/** Every external link in `html` opens in a new tab, with `note` for screen readers. */
export function openExternalLinksInNewTabs(html: string, note: string): string {
  let out = '';
  let last = 0;
  for (const match of html.matchAll(EXTERNAL_LINK)) {
    const [tag, before = '', href = '', after = ''] = match;
    const start = match.index;
    const attributes = `${before} ${after}`;
    if (!isExternal(href) || /\starget=/.test(attributes)) continue;
    const end = html.indexOf('</a>', start + tag.length);
    if (end === -1) continue;
    out +=
      html.slice(last, start) +
      `<a${before} href="${href}"${after} target="_blank" rel="noopener external">` +
      html.slice(start + tag.length, end) +
      `<span class="sr-only"> ${note}</span>`;
    last = end;
  }
  return out + html.slice(last);
}

export const onRequest = defineMiddleware(async (context, next) => {
  const response = await next();
  if (!(response.headers.get('content-type') ?? '').includes('text/html')) return response;
  const first = context.url.pathname.split('/')[1];
  const locale = isLocale(first) ? first : DEFAULT_LOCALE;
  const html = openExternalLinksInNewTabs(
    await response.text(),
    useTranslations(locale)('nav.newTab'),
  );
  return new Response(html, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
});
