// Arsu's latest release at build time, for the HTML: its version and the
// direct links to its files. Pages then refresh them from the site's own
// /api/release.json (worker/index.ts, ReleaseRefresh.astro), so they stay
// current between builds; what's built in is what search engines and visitors
// without JavaScript see. When GitHub can't be reached, the build goes on with
// site.ts's version, and says so.

import { fallbackRelease, gitHubHeaders, parseRelease, RELEASE_API_URL } from './release-core';

import type { Release } from './release-core';

export type { Release, ReleaseField } from './release-core';

async function fetchRelease(): Promise<Release> {
  try {
    const { GITHUB_TOKEN } = process.env;
    const response = await fetch(RELEASE_API_URL, {
      headers: gitHubHeaders(GITHUB_TOKEN),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error(`GitHub answered ${String(response.status)}`);
    const release = parseRelease(await response.json());
    if (release === null) throw new Error('GitHub’s answer is not a release');
    return release;
  } catch (error) {
    const fallback = fallbackRelease();
    // Build-time only: tells whoever runs the build that the fallback is in use.
    // eslint-disable-next-line no-console
    console.warn(
      `[release] Couldn't read the latest release (${String(error)}); using ${fallback.version} from site.ts.`,
    );
    return fallback;
  }
}

let cached: Promise<Release> | undefined;

/** The latest release, fetched once per build and shared by every page. */
export function latestRelease(): Promise<Release> {
  cached ??= fetchRelease();
  return cached;
}
