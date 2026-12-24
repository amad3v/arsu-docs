// Arsu's latest release, read from GitHub once per build: its version and the
// direct links to its files. The site is only static files, so it shows a new
// release once it's rebuilt (.github/workflows/site.yml does it every day, and
// on demand). When GitHub can't be reached, the build goes on with site.ts's
// version, and says so; with REQUIRE_RELEASE=1 (what gets published), it fails.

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

const RELEASE_API_URL = `${REPO_URL.replace('https://github.com/', 'https://api.github.com/repos/')}/releases/latest`;

/** Headers for GitHub's API; `token` raises its limit of 60 anonymous requests an hour. */
function gitHubHeaders(token?: string): Record<string, string> {
  return {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'arsu-docs',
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
function parseRelease(json: unknown): Release | null {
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
function fallbackRelease(): Release {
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

async function fetchRelease(): Promise<Release> {
  const { GITHUB_TOKEN, REQUIRE_RELEASE } = process.env;
  try {
    const response = await fetch(RELEASE_API_URL, {
      headers: gitHubHeaders(GITHUB_TOKEN),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error(`GitHub answered ${String(response.status)}`);
    const release = parseRelease(await response.json());
    if (release === null) throw new Error('GitHub’s answer is not a release');
    return release;
  } catch (error) {
    // Publishing the fallback would replace the download links by older ones.
    if (REQUIRE_RELEASE === '1') {
      throw new Error('Couldn’t read the latest release from GitHub', { cause: error });
    }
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
