// Takes the website's screenshots: renders arsu's real frontend, served by its
// own Vite dev server, in Chromium against the fake backend, and writes one PNG
// per scene, platform and theme, plus manifest.json.
//
//   node scripts/screenshots/run.ts [--scene id] [--platform phone|desktop] [--theme light|dark]
//
// ARSU_DIR points at the arsu checkout (default: ../arsu-public next to this repo).

import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { argv, env, exit } from 'node:process';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { chromium } from 'playwright';

import { baseConfig, FROZEN_TIME } from './data.ts';
import { installFakeBackend } from './fake-backend.ts';
import { SCENES } from './scenes.ts';

import type { Platform, Plan, Scene, Step } from './scenes.ts';
import type { ChildProcess } from 'node:child_process';
import type { Browser, BrowserContextOptions, Page } from 'playwright';

type ThemeName = 'light' | 'dark';

const here = dirname(fileURLToPath(import.meta.url));
const websiteDir = resolve(here, '../..');
const arsuDir = resolve(env.ARSU_DIR ?? join(websiteDir, '../arsu-public'));
const outDir = join(websiteDir, 'src/assets/screenshots');

/** The checkout's version, for the screens that show it. */
const { version: arsuVersion } = JSON.parse(
  readFileSync(join(arsuDir, 'package.json'), 'utf8'),
) as { version: string };

const PLATFORMS: Platform[] = ['phone', 'desktop'];
const THEMES: ThemeName[] = ['light', 'dark'];

/** The two interfaces: arsu picks the touch one from "Android" in the user agent. */
const DEVICES: Record<Platform, BrowserContextOptions> = {
  phone: {
    viewport: { width: 412, height: 915 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    userAgent:
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36',
  },
  desktop: {
    // The window of src-tauri/tauri.conf.json.
    viewport: { width: 860, height: 800 },
    deviceScaleFactor: 2,
    userAgent:
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15',
  },
};

// ─── The browser ─────────────────────────────────────────────────────────────

/**
 * The browser to launch. Playwright's own pick (the headless shell of its
 * version) is used when installed; otherwise the newest full Chromium in the
 * browser cache, so a cache from a neighbouring release still works.
 * CHROMIUM_PATH overrides both.
 */
function chromiumPath(): string | undefined {
  if (env.CHROMIUM_PATH !== undefined) return env.CHROMIUM_PATH;
  if (existsSync(chromium.executablePath())) return undefined;
  const cache = env.PLAYWRIGHT_BROWSERS_PATH ?? join(homedir(), '.cache/ms-playwright');
  const newest = readdirSync(cache)
    .filter((name) => /^chromium-\d+$/.test(name))
    .sort((a, b) => Number(b.slice(9)) - Number(a.slice(9)))
    .map((name) => join(cache, name, 'chrome-linux64/chrome'))
    .find((path) => existsSync(path));
  return newest;
}

// ─── The arsu dev server ─────────────────────────────────────────────────────

function freePort(): Promise<number> {
  return new Promise((done, fail) => {
    const server = createServer();
    server.once('error', fail);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      server.close(() => {
        if (address !== null && typeof address === 'object') done(address.port);
        else fail(new Error('no port'));
      });
    });
  });
}

async function startArsu(): Promise<{ url: string; stop: () => void }> {
  const port = await freePort();
  const vite = join(arsuDir, 'node_modules/vite/bin/vite.js');
  const childEnv = { ...env, TAURI_DEV_HOST: '' };
  const child: ChildProcess = spawn(
    process.execPath,
    [vite, '--port', String(port), '--strictPort', '--host', '127.0.0.1'],
    { cwd: arsuDir, env: childEnv, stdio: ['ignore', 'ignore', 'inherit'] },
  );
  const stop = () => {
    child.kill('SIGTERM');
  };
  const url = `http://127.0.0.1:${port}/`;

  for (let attempt = 0; attempt < 120; attempt += 1) {
    if (child.exitCode !== null) throw new Error("arsu's Vite dev server exited early");
    try {
      if ((await fetch(url)).ok) return { url, stop };
    } catch {
      // Not listening yet.
    }
    await new Promise((later) => setTimeout(later, 500));
  }
  stop();
  throw new Error("arsu's Vite dev server did not start in 60 seconds");
}

// ─── Scenes ──────────────────────────────────────────────────────────────────

/** Lets fonts load and animations finish, so a run draws the same pixels as the last. */
async function settle(page: Page, extraMs = 0): Promise<void> {
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await page.waitForTimeout(450 + extraMs);
}

/** Drags the row with the button `name` sideways with a finger, and lifts it if `release`. */
async function swipe(page: Page, name: string, by: number, release: boolean): Promise<void> {
  const box = await page.getByRole('button', { name }).first().boundingBox();
  if (box === null) throw new Error(`nothing to swipe: ${name}`);
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  const session = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', touchPoints: object[]) =>
    session.send('Input.dispatchTouchEvent', { type, touchPoints } as never);
  await touch('touchStart', [{ x, y }]);
  for (let step = 1; step <= 10; step += 1) {
    await touch('touchMove', [{ x: x + (by * step) / 10, y }]);
  }
  if (release) await touch('touchEnd', []);
}

async function runStep(page: Page, step: Step): Promise<void> {
  if ('click' in step) {
    await page
      .getByRole(step.role ?? 'button', { name: step.click, exact: step.exact ?? false })
      .click();
    await settle(page);
  } else if ('hover' in step) {
    await page.getByRole(step.role, { name: step.hover }).hover();
    await settle(page);
  } else if ('fill' in step) {
    const field =
      step.by === 'placeholder'
        ? page.getByPlaceholder(step.fill, { exact: true })
        : page.getByLabel(step.fill, { exact: true });
    await field.fill(step.text);
  } else if ('check' in step) {
    await page.getByRole('checkbox', { name: step.check }).check();
    await settle(page);
  } else if ('swipe' in step) {
    await swipe(page, step.swipe, step.by, step.release ?? false);
    await settle(page);
  } else {
    await settle(page, step.settle);
  }
}

async function takeScene(
  browser: Browser,
  url: string,
  scene: Scene,
  plan: Plan,
  platform: Platform,
  theme: ThemeName,
): Promise<string[]> {
  const context = await browser.newContext({
    ...DEVICES[platform],
    colorScheme: theme,
    locale: 'en-US',
    timezoneId: 'UTC',
    reducedMotion: 'reduce',
  });
  const problems: string[] = [];
  try {
    const page = await context.newPage();
    page.on('pageerror', (error) => problems.push(`page error: ${error.message}`));
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push(`console: ${message.text()}`);
    });

    const config = baseConfig(platform, arsuVersion);
    config.theme = theme;
    plan.backend?.(config);

    await page.clock.setFixedTime(FROZEN_TIME);
    await page.addInitScript(installFakeBackend, config);
    await page.addInitScript((value) => localStorage.setItem('theme_cache', value), theme);
    await page.goto(url);
    await page.locator('#root > *').first().waitFor();
    await settle(page);

    for (const step of plan.steps) await runStep(page, step);
    // Park the pointer, unless a hover or a swipe is what the scene shows.
    if (!plan.steps.some((step) => 'hover' in step || 'swipe' in step)) await page.mouse.move(0, 0);
    await settle(page);

    const file = join(outDir, platform, theme, `${scene.id}.png`);
    mkdirSync(dirname(file), { recursive: true });
    await page.screenshot({ path: file, animations: 'disabled', caret: 'hide' });
    return problems;
  } finally {
    await context.close();
  }
}

// ─── Manifest ────────────────────────────────────────────────────────────────

function manifestFor(scenes: Scene[]) {
  return {
    note: 'Generated by scripts/screenshots/run.ts; do not edit.',
    path: 'src/assets/screenshots/<platform>/<theme>/<id>.png',
    themes: THEMES,
    viewports: {
      phone: DEVICES.phone.viewport,
      desktop: DEVICES.desktop.viewport,
    },
    scenes: scenes.map((scene) => {
      const labels: Partial<Record<Platform, string[]>> = {};
      const fields: Partial<Record<Platform, string[]>> = {};
      for (const platform of PLATFORMS) {
        const plan = scene[platform];
        if (plan === undefined) continue;
        labels[platform] = plan.steps.flatMap((step) =>
          'click' in step
            ? [step.click]
            : 'hover' in step
              ? [step.hover]
              : 'check' in step
                ? [step.check]
                : [],
        );
        fields[platform] = plan.steps.flatMap((step) => ('fill' in step ? [step.fill] : []));
      }
      return {
        id: scene.id,
        platforms: PLATFORMS.filter((platform) => scene[platform] !== undefined),
        description: scene.description,
        labels,
        fields,
      };
    }),
  };
}

// ─── Main ────────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  const { values } = parseArgs({
    args: argv.slice(2),
    options: {
      scene: { type: 'string' },
      platform: { type: 'string' },
      theme: { type: 'string' },
    },
  });
  const scenes = SCENES.filter((scene) => values.scene === undefined || scene.id === values.scene);
  const platforms = PLATFORMS.filter((p) => values.platform === undefined || p === values.platform);
  const themes = THEMES.filter((t) => values.theme === undefined || t === values.theme);
  const filtered = scenes.length !== SCENES.length || platforms.length !== 2 || themes.length !== 2;

  const arsu = await startArsu();
  const executablePath = chromiumPath();
  const browser = await chromium.launch(executablePath === undefined ? {} : { executablePath });
  let failures = 0;
  try {
    // The first load makes Vite bundle its dependencies, and may reload the page once.
    const warmUp = await browser.newPage();
    await warmUp.addInitScript(installFakeBackend, baseConfig('desktop', arsuVersion));
    await warmUp.goto(arsu.url, { waitUntil: 'networkidle' });
    await warmUp.waitForTimeout(2_000);
    await warmUp.close();

    for (const scene of scenes) {
      for (const platform of platforms) {
        const plan = scene[platform];
        if (plan === undefined) continue;
        for (const theme of themes) {
          const label = `${platform}/${theme}/${scene.id}`;
          try {
            const problems = await takeScene(browser, arsu.url, scene, plan, platform, theme);
            console.log(`ok    ${label}`);
            for (const problem of problems) console.log(`        ${problem}`);
          } catch (error) {
            failures += 1;
            const message = error instanceof Error ? error.message.split('\n')[0] : String(error);
            console.log(`FAIL  ${label}: ${message}`);
          }
        }
      }
    }
  } finally {
    await browser.close();
    arsu.stop();
  }

  if (!filtered && failures === 0) {
    writeFileSync(
      join(outDir, 'manifest.json'),
      `${JSON.stringify(manifestFor(SCENES), null, 2)}\n`,
    );
    console.log('wrote manifest.json');
  }
  if (failures > 0) exit(1);
}

await main();
