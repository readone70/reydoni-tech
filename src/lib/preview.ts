import "server-only";
import { io } from "next/cache";
import { draftMode } from "next/headers";

/** True while this browser is previewing unpublished changes (Draft Mode). */
export async function isPreview() {
  return (await draftMode()).isEnabled;
}

/**
 * Wraps a `"use cache"` reader so that preview (Draft Mode) calls `live` instead.
 *
 * Why this exists: Next.js never stores `"use cache"` results in Draft Mode. Its
 * prefetch renders run twice (first to fill caches, then for real) and expect the
 * first pass to have stored every cached result, so in preview each cached call
 * misses the second time and logs "Unexpected cache miss after cache warming
 * phase". In preview the cache is skipped anyway, so calling `live` directly loses
 * nothing and keeps the server log clean. Visitors still get `cached`.
 *
 * Draft Mode must be checked here, outside the cache. Outside a request (build-time
 * prerendering) it reads as off, so pages still prerender with cached content.
 * The preview read waits for `io()`: uncached database reads must happen at request
 * time (the pg driver reads the clock), not in a prefetch prerender.
 */
export function cachedUnlessPreview<Args extends unknown[], Result>(
  cached: (...args: Args) => Promise<Result>,
  live: (...args: Args) => Promise<Result>,
) {
  return async (...args: Args): Promise<Result> => {
    if (!(await isPreview())) return cached(...args);
    await io();
    return live(...args);
  };
}
