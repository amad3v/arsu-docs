// What Arsu's latest release is, from GitHub's answer: shared by the build
// (release.ts, for the HTML) and the site's Worker (worker/index.ts, for
// /api/release.json, which pages read to stay current between builds).
// No Astro, Node or browser API here: it runs in all three.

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
}

/** The fields of a Release that pages can show; `data-release` attributes name them. */
export type ReleaseField = keyof Release;

export const RELEASE_API_URL = `${REPO_URL.replace('https://github.com/', 'https://api.github.com/repos/')}/releases/latest`;

/** Where pages read the current release. */
export const RELEASE_ENDPOINT = '/api/release.json';

/** Headers for GitHub's API; `token` raises its limit of 60 anonymous requests an hour. */
export function gitHubHeaders(token?: string): Record<string, string> {
  return {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'arsu-website',
    ...(token !== undefined && token !== '' ? { Authorization: `Bearer ${token}` } : {}),
  };
}

interface GitHubRelease {
  tag_name: string;
  html_url: string;
  assets: { name: string; browser_download_url: string }[];
}

function isGitHubRelease(value: unknown): value is GitHubRelease {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Partial<GitHubRelease>;
  return (
    typeof v.tag_name === 'string' && typeof v.html_url === 'string' && Array.isArray(v.assets)
  );
}

/** The release GitHub described, or null if the answer isn't one. */
export function parseRelease(json: unknown): Release | null {
  if (!isGitHubRelease(json)) return null;
  const version = json.tag_name.replace(/^v/, '');
  const asset = (name: string): string =>
    json.assets.find((a) => a.name === name)?.browser_download_url ?? json.html_url;
  return {
    version,
    pageUrl: json.html_url,
    apk: asset(`arsu-${version}.apk`),
    deb: asset(`arsu_${version}_amd64.deb`),
    rpm: asset(`arsu-${version}-1.x86_64.rpm`),
    sums: asset('SHA256SUMS'),
    sumsSignature: asset('SHA256SUMS.asc'),
  };
}

/** What a build shows when GitHub can't be reached: site.ts's version, the release page for every file. */
export function fallbackRelease(): Release {
  return {
    version: APP_VERSION,
    pageUrl: RELEASES_URL,
    apk: RELEASES_URL,
    deb: RELEASES_URL,
    rpm: RELEASES_URL,
    sums: RELEASES_URL,
    sumsSignature: RELEASES_URL,
  };
}
