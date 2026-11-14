// Arsu's latest release, read from GitHub once per build: its version, and the
// direct links to its files. When GitHub can't be reached (offline, rate
// limit), the build goes on with the version in site.ts and links to the
// release page instead, and says so.
//
// The site shows what was latest when it was built: rebuild it after a release.

import { APP_VERSION, RELEASES_URL, REPO_URL } from './site';

export interface Release {
  /** e.g. "1.2.3", without the tag's "v". */
  version: string;
  /** The release's page on GitHub. */
  pageUrl: string;
  /** Direct download links; the release page where a file is missing. */
  apk: string;
  deb: string;
  rpm: string;
  sums: string;
  sumsSignature: string;
  /** Whether this came from GitHub (false: the fallback). */
  live: boolean;
}

interface GitHubRelease {
  tag_name: string;
  html_url: string;
  assets: { name: string; browser_download_url: string }[];
}

const API_URL = `${REPO_URL.replace('https://github.com/', 'https://api.github.com/repos/')}/releases/latest`;

function fallback(): Release {
  return {
    version: APP_VERSION,
    pageUrl: RELEASES_URL,
    apk: RELEASES_URL,
    deb: RELEASES_URL,
    rpm: RELEASES_URL,
    sums: RELEASES_URL,
    sumsSignature: RELEASES_URL,
    live: false,
  };
}

async function fetchRelease(): Promise<Release> {
  // Optional: a token raises GitHub's limit of 60 anonymous requests an hour.
  const { GITHUB_TOKEN } = process.env;
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'arsu-website-build',
    ...(GITHUB_TOKEN !== undefined && GITHUB_TOKEN !== ''
      ? { Authorization: `Bearer ${GITHUB_TOKEN}` }
      : {}),
  };
  try {
    const response = await fetch(API_URL, { headers, signal: AbortSignal.timeout(10_000) });
    if (!response.ok) throw new Error(`GitHub answered ${String(response.status)}`);
    const release = (await response.json()) as GitHubRelease;
    const version = release.tag_name.replace(/^v/, '');
    const asset = (name: string): string =>
      release.assets.find((a) => a.name === name)?.browser_download_url ?? release.html_url;
    return {
      version,
      pageUrl: release.html_url,
      apk: asset(`arsu-${version}.apk`),
      deb: asset(`arsu_${version}_amd64.deb`),
      rpm: asset(`arsu-${version}-1.x86_64.rpm`),
      sums: asset('SHA256SUMS'),
      sumsSignature: asset('SHA256SUMS.asc'),
      live: true,
    };
  } catch (error) {
    // Build-time only: tells whoever runs the build that the fallback is in use.
    // eslint-disable-next-line no-console
    console.warn(
      `[release] Couldn't read the latest release (${String(error)}); using ${APP_VERSION} from site.ts.`,
    );
    return fallback();
  }
}

let cached: Promise<Release> | undefined;

/** The latest release, fetched once per build and shared by every page. */
export function latestRelease(): Promise<Release> {
  cached ??= fetchRelease();
  return cached;
}
