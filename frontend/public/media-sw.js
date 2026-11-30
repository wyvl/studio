/* Google Photos media byte cache.
 *
 * Google's lh3.googleusercontent.com URLs carry no CORS headers, so the page can't
 * fetch()/read them to stash in IndexedDB. This worker instead intercepts requests
 * to `/__gphoto__/<mediaItemId>/<encoded size suffix>?u=<encoded baseUrl>` and
 * keeps the bytes in the Cache Storage API, keyed by mediaItemId + size only (the
 * `u` baseUrl rotates/expires, so it's dropped from the key). Once an entry is
 * cached the media loads with no request to Google.
 */

const CACHE_NAME = "gphoto-media-v1";
const PREFIX = "/__gphoto__/";

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((n) => n !== CACHE_NAME && n.startsWith("gphoto-media")).map((n) => caches.delete(n)));
      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(PREFIX)) return;
  event.respondWith(serve(url));
});

async function serve(url) {
  // Stable cache key: same-origin, path only (mediaItemId + size), no query.
  const cacheKey = new Request(url.origin + url.pathname);

  const cache = await caches.open(CACHE_NAME);
  const hit = await cache.match(cacheKey);
  if (hit) return hit;

  const rest = url.pathname.slice(PREFIX.length);
  const slash = rest.indexOf("/");
  const suffix = slash >= 0 ? decodeURIComponent(rest.slice(slash + 1)) : "";
  const upstream = url.searchParams.get("u");
  if (!upstream) return new Response("missing upstream url", { status: 400 });

  try {
    // Cross-origin with no CORS headers -> opaque response. Fine for <img>/<video>;
    // it just can't be read by script, which we don't need.
    const res = await fetch(upstream + suffix, { mode: "no-cors" });
    // An opaque response reports status 0, so res.ok can't be trusted. Cache it;
    // a genuinely broken load will just cache-miss-refetch next time the app
    // requests a fresh baseUrl.
    try {
      await cache.put(cacheKey, res.clone());
    } catch (err) {
      // Quota exceeded / put rejected - serve the response uncached.
    }
    return res;
  } catch (err) {
    return new Response("upstream fetch failed", { status: 502 });
  }
}
