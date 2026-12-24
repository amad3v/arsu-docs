# Screenshots

Arsu sets `FLAG_SECURE` on Android, so a real screenshot of it is black. These
screenshots are instead taken of arsu's real frontend, served by arsu's own Vite
dev server and rendered in Chromium against a fake backend: the same components,
styles and fonts, with invented accounts.

## Run

```sh
node scripts/screenshots/run.ts
```

Needs Node 26 (it runs the TypeScript directly), the `playwright` package of
this repo with a Chromium in `~/.cache/ms-playwright`, the `qrencode` program
(it draws the fake QR codes), and an arsu checkout with its dependencies
installed (`pnpm install` there). The checkout is `../arsu-public` unless `ARSU_DIR`
says otherwise:

```sh
ARSU_DIR=/path/to/arsu node scripts/screenshots/run.ts
```

Options, to redo part of it (the manifest is only written by a full run):

```sh
node scripts/screenshots/run.ts --scene sync-invite --platform phone --theme dark
```

`CHROMIUM_PATH` picks the browser executable by hand; without it Playwright's own
browser is used, or else the newest full Chromium in its cache.

About shows the version in the checkout's `package.json`: take the screenshots
from a release's checkout before publishing them.

The runner starts arsu's dev server on a free port and stops it at the end. It
changes nothing in the arsu checkout (Vite keeps its dependency cache in arsu's
`node_modules/.vite`).

## Output

`src/assets/screenshots/<platform>/<theme>/<scene>.png`, for platform `phone`
or `desktop` and theme `light` or `dark`, and `src/assets/screenshots/manifest.json`:
each scene's id, platforms, a one-line description, the labels clicked to reach
it (`labels`) and the labelled fields filled in (`fields`), per platform.

The phone is 412 x 915 and the desktop 860 x 800 (the app's window), both at a
device scale factor of 2. Arsu shows its touch interface when the user agent
says Android; the runner sets that for the phone.

## How it stays the same from run to run

- Time is frozen (`FROZEN_TIME` in `data.ts`) at a second where every 30-second
  code has 20 seconds left, so the countdowns are a third gone.
- The fake backend returns fixed codes; it computes none.
- Locale `en-US`, time zone UTC, reduced motion, animations and the caret off,
  fonts loaded before each shot.

## Files

- `fake-backend.ts`: the stand-in for arsu's Rust commands (`window.__TAURI_INTERNALS__`).
- `data.ts`: the fictional vault, devices and QR codes.
- `scenes.ts`: every scene, as data (steps to click, fill, tick and swipe). To add one, add an entry.
- `run.ts`: the runner.

When arsu adds a command the frontend calls, the runner prints
`unhandled command: <name>`; add it to `fake-backend.ts`.
