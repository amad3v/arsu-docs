# Arsu docs

The website and user manual of [Arsu](https://github.com/amad3v/arsu), the offline TOTP/HOTP authenticator for Linux and Android. It's a static site, served at <https://amad3v.github.io/arsu/>.

Built with [Astro](https://astro.build), with [SolidJS](https://www.solidjs.com) and [Ark UI](https://ark-ui.com) for the few interactive parts (theme menu, phone menu) and [UnoCSS](https://unocss.dev) with the app's own colour tokens and shortcuts. Every page is rendered to HTML at build time, so search engines and link previews see the whole page, and it works without JavaScript.

## Working on it

```sh
pnpm install
pnpm dev        # http://localhost:4321/arsu/, with hot reload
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

## Screenshots

`pnpm screenshots` renders the app's real interface (from a checkout of the arsu repository in `../arsu-public`, or `ARSU_DIR`) in a browser, against a fake backend with made-up accounts, as a phone and as a computer, in light and dark. See `scripts/screenshots/README.md`. Run it again after a release that changes the interface.

## Adding a language

1. Add it to `LOCALES` in `src/i18n/config.ts`.
2. Translate the strings of `src/i18n/ui.ts` and `src/i18n/home.ts` (anything missing falls back to English).
3. Translate pages into `src/content/docs/<lang>/`, with the same file names as in `en/`. A page not translated yet shows the English one, with a note.

Routes (`/<lang>/…`), the sitemap and the `hreflang` links follow by themselves.

## Baseline

The site uses only web features that [Baseline](https://web.dev/baseline) calls _widely available_: `browserslist` says so, Vite builds for it, and ESLint enforces it for scripts (`eslint-plugin-baseline-js`) and CSS (`@eslint/css`). Anything newer must be feature-detected and optional (the theme's crossfade, for one).

## Deploying

This repository holds the source; GitHub Pages serves the site from another one, [`amad3v/amad3v.github.io`](https://github.com/amad3v/amad3v.github.io), which only ever receives the built files. `.github/workflows/site.yml` does both parts:

1. **Build**, for every push and pull request: the checks above, then `pnpm build`.
2. **Publish**, from `main` only and if the build passed: replaces the `arsu/` folder of the publishing repository with `dist/`, and puts `robots.txt` at its root, the only place it's read from. The root's `404.html` is that repository's own, shared by every site there, so this site's isn't published.

The publish job pushes with a deploy key that can write to the publishing repository and nothing else: the secret `PAGES_DEPLOY_KEY` of the `pages` environment, which only `main` can use.

The latest Arsu release (version and download links) is read from GitHub at build time. The workflow also runs every day, so a new release shows within a day; to have it at once, run it by hand (Actions → Site → Run workflow). A build to publish fails if the release can't be read, rather than going back to older links.

To move the site, change `SITE_URL` in `src/lib/site.ts`, and `PAGES_REPO`, `SITE_DIR` and the environment's `url` in the workflow. Links in the manual are written from the site's root (`/docs/sync/`); the build adds the path the site is served under.

## License

[MIT](LICENSE)
