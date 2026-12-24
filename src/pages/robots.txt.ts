// Everything may be crawled; the sitemap lists every page. Crawlers only read
// it at the host's root, where site.yml copies it.
import { SITE_URL } from '@lib/site';

import type { APIRoute } from 'astro';

export const GET: APIRoute = () => {
  const sitemap = new URL('sitemap-index.xml', SITE_URL).href;
  return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${sitemap}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
