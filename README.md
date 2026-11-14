# Arsu website

The website and user manual of [Arsu](https://github.com/amad3v/arsu), the offline TOTP/HOTP authenticator for Linux and Android. It's a static site, served at <https://arsu.amad3v.workers.dev>.

Built with [Astro](https://astro.build), with [SolidJS](https://www.solidjs.com) and [Ark UI](https://ark-ui.com) for the few interactive parts (theme menu, phone menu) and [UnoCSS](https://unocss.dev) with the app's own colour tokens and shortcuts. Every page is rendered to HTML at build time, so search engines and link previews see the whole page, and it works without JavaScript.

## Working on it

```sh
pnpm install
pnpm dev        # http://localhost:4321, with hot reload
pnpm build      # the site, in dist/
pnpm preview    # serve dist/ as it will be served
```

Checks, as CI runs them:

```sh
pnpm lint && pnpm fmt:check && pnpm check && pnpm build
```

## Where things are

| Path                       | What                                                                                                    |
| -------------------------- | ------------------------------------------------------------------------------------------------------- |
| `src/content/docs/<lang>/` | The manual: one Markdown/MDX file per page; front matter sets its title, description, section and order |
| `src/i18n/`                | Languages (`config.ts`), interface strings (`ui.ts`), the home page's text (`home.ts`)                  |
| `src/components/pages/`    | The home page and a manual page; `src/pages/` only routes to them, per language                         |
| `src/lib/site.ts`          | The site's URL, the app's version, project links                                                        |
| `src/assets/screenshots/`  | The app's screenshots, made by `scripts/screenshots` (see its README)                                   |
| `scripts/og/`              | The link-preview image, `public/og.png`                                                                 |
| `public/_headers`          | Cloudflare response headers                                                                             |

## Screenshots

`pnpm screenshots` renders the app's real interface (from a checkout of the arsu repository next to this one, or `ARSU_DIR`) in a browser, against a fake backend with made-up accounts, as a phone and as a computer, in light and dark. See `scripts/screenshots/README.md`. Run it again after a release that changes the interface.

## Adding a language

1. Add it to `LOCALES` in `src/i18n/config.ts`.
2. Translate the strings of `src/i18n/ui.ts` and `src/i18n/home.ts` (anything missing falls back to English).
3. Translate pages into `src/content/docs/<lang>/`, with the same file names as in `en/`. A page not translated yet shows the English one, with a note.

Routes (`/<lang>/…`), the sitemap and the `hreflang` links follow by themselves.

## Baseline

The site uses only web features that [Baseline](https://web.dev/baseline) calls _widely available_: `browserslist` says so, Vite builds for it, and ESLint enforces it for scripts (`eslint-plugin-baseline-js`) and CSS (`@eslint/css`). Anything newer must be feature-detected and optional (the theme's crossfade, for one).

## Deploying

The site is served by Cloudflare Workers as static assets (`wrangler.jsonc`), deployed by **Workers Builds** from this repository through Cloudflare's GitHub app:

| Setting         | Value                                                     |
| --------------- | --------------------------------------------------------- |
| Build command   | `pnpm lint && pnpm fmt:check && pnpm check && pnpm build` |
| Deploy command  | `npx wrangler deploy`                                     |
| Preview command | `npx wrangler versions upload`                            |
| Path            | `/`                                                       |

Everything is a static file except `/api/release.json`, served by a small Worker (`worker/index.ts`): Arsu's latest release from GitHub, cached for ten minutes. Pages read it to show the current version and download links, so a new Arsu release shows on the site without a rebuild; the values built into the HTML are the fallback. An optional `GITHUB_TOKEN` secret on the Worker raises GitHub's rate limit (60 requests an hour without one, plenty with the cache).

A push to `main` goes live only if the build command passes; other branches get a preview URL. Node's version is in `.node-version`. `.github/workflows/checks.yml` runs the same checks on GitHub, for pull requests.

## License

[MIT](LICENSE)
