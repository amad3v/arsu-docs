// The site's Worker. Everything is a static file from dist/, served by
// Cloudflare without running this code, except /api/* (see
// `run_worker_first` in wrangler.jsonc):
//
//   GET /api/release.json → Arsu's latest release, from GitHub, cached for
//   ten minutes; when GitHub refuses (its anonymous rate limit is per IP, and
//   Cloudflare's IPs are shared), the last good answer, kept for a day. Pages read it to show the current version and download
//   links without a rebuild, and visitors never contact GitHub themselves.
//
//   GET /google<token>.html → Google Search Console's verification file
//   (public/), at that exact address. Cloudflare's asset handling would
//   redirect it to the address without ".html", and Google wants no redirect.

import {
  gitHubHeaders,
  parseRelease,
  RELEASE_API_URL,
  RELEASE_ENDPOINT,
} from '../src/lib/release-core';

// The few Workers runtime types this file uses (the full set would come from
// @cloudflare/workers-types).
interface Env {
  ASSETS: { fetch: (request: Request) => Promise<Response> };
  /** Optional secret: raises GitHub's rate limit. */
  GITHUB_TOKEN?: string;
}

interface ExecutionContext {
  waitUntil: (promise: Promise<unknown>) => void;
}

declare const caches: { default: Cache };

/** Google Search Console's verification files: public/google<token>.html. */
const GOOGLE_VERIFICATION = /^\/google[0-9a-f]+\.html$/;

/** How long an answer is reused, at Cloudflare and in browsers. */
const CACHE_SECONDS = 600;

/** How long the last good answer is kept, for when GitHub refuses. */
const STALE_SECONDS = 86_400;

function json(body: unknown, status: number, maxAge: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': `public, max-age=${String(maxAge)}`,
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

async function release(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const cache = caches.default;
  const key = new Request(new URL(RELEASE_ENDPOINT, request.url).href);
  const staleKey = new Request(new URL(`${RELEASE_ENDPOINT}?last-good`, request.url).href);
  const hit = await cache.match(key);
  if (hit !== undefined) return hit;

  try {
    const answer = await fetch(RELEASE_API_URL, { headers: gitHubHeaders(env.GITHUB_TOKEN) });
    if (!answer.ok) throw new Error(`GitHub answered ${String(answer.status)}`);
    const parsed = parseRelease(await answer.json());
    if (parsed === null) throw new Error('GitHub’s answer is not a release');
    const response = json(parsed, 200, CACHE_SECONDS);
    ctx.waitUntil(
      Promise.all([
        cache.put(key, response.clone()),
        cache.put(staleKey, json(parsed, 200, STALE_SECONDS)),
      ]),
    );
    return response;
  } catch {
    const stale = await cache.match(staleKey);
    if (stale !== undefined) {
      // Served briefly, so the next visit asks GitHub again.
      const body: unknown = await stale.json();
      return json(body, 200, 60);
    }
    // Pages keep the release they were built with.
    return json({ error: 'release unavailable' }, 502, 60);
  }
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === RELEASE_ENDPOINT) {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
      }
      return release(request, env, ctx);
    }
    if (GOOGLE_VERIFICATION.test(pathname)) {
      // The asset handling serves foo.html at /foo: ask for it there.
      const file = await env.ASSETS.fetch(
        new Request(new URL(pathname.slice(0, -'.html'.length), request.url), request),
      );
      return new Response(file.body, { status: file.status, headers: file.headers });
    }
    return env.ASSETS.fetch(request);
  },
};
