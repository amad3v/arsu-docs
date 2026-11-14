// Renders scripts/og/og.html to public/og.png, the image link previews show.
import { fileURLToPath } from 'node:url';

import { chromium } from 'playwright';

const html = new URL('og.html', import.meta.url);
const out = fileURLToPath(new URL('../../public/og.png', import.meta.url));

// CHROMIUM_PATH: a Chromium to use instead of Playwright's own download.
const { CHROMIUM_PATH } = process.env;
const browser = await chromium.launch(
  CHROMIUM_PATH === undefined ? {} : { executablePath: CHROMIUM_PATH },
);
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(html.href);
await page.screenshot({ path: out });
await browser.close();
