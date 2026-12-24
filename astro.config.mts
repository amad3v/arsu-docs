import { createHash } from 'node:crypto';

import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import solid from '@astrojs/solid-js';
import unocss from '@unocss/astro';
import { defineConfig } from 'astro/config';
import { generateHydrationScript } from 'solid-js/web';

import { DEFAULT_LOCALE, LOCALE_CODES, LOCALES } from './src/i18n/config';
import { BASE_PATH, SITE_URL } from './src/lib/site';

/**
 * The CSP hash of the script Solid puts in each page with an island, to replay
 * events that happen before hydration. Astro hashes its own scripts, not this
 * one; computed from Solid itself, it follows Solid's updates.
 */
function solidHydrationScriptHash(): `sha256-${string}` {
  const body = /<script[^>]*>([\s\S]*?)<\/script>/.exec(generateHydrationScript())?.[1];
  if (body === undefined) throw new Error('the shape of Solid’s hydration script has changed');
  return `sha256-${createHash('sha256').update(body).digest('base64')}`;
}

export default defineConfig({
  site: new URL(SITE_URL).origin,
  base: BASE_PATH === '' ? '/' : BASE_PATH,
  // Every page is a folder with an index.html, and its canonical URL ends in "/".
  trailingSlash: 'always',
  build: { format: 'directory' },
  i18n: {
    locales: [...LOCALE_CODES],
    defaultLocale: DEFAULT_LOCALE,
    // English at the root (docs/install/); any other language under its code (fr/docs/install/).
    routing: { prefixDefaultLocale: false },
  },
  integrations: [
    // Before the frameworks, so that their components' classes are extracted too.
    unocss({ injectReset: false }),
    solid(),
    mdx(),
    sitemap({
      i18n: {
        defaultLocale: DEFAULT_LOCALE,
        locales: Object.fromEntries(LOCALE_CODES.map((code) => [code, LOCALES[code].hreflang])),
      },
    }),
  ],
  markdown: {
    // Prism marks code with classes, coloured by global.css in both themes.
    // (Shiki colours it with inline styles, which the CSP below would block.)
    syntaxHighlight: 'prism',
  },
  // A Content Security Policy in a <meta> tag on every page, with the hash of
  // each script and style Astro writes: nothing else can run.
  security: {
    csp: {
      scriptDirective: { hashes: [solidHydrationScriptHash()] },
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        // Fontsource inlines its smallest font files as data: URLs.
        "font-src 'self' data:",
        "connect-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'none'",
      ],
    },
  },
  // Links are prefetched when they come into view, so moving through the manual is instant.
  prefetch: { prefetchAll: true, defaultStrategy: 'viewport' },
  vite: {
    resolve: { tsconfigPaths: true },
  },
});
