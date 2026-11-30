// Google Photos media byte cache (see also public/media-sw.js).
//
// Google's lh3.googleusercontent.com URLs send no CORS headers, so the page can't
// fetch()/read the bytes to store them itself. A service worker instead intercepts
// requests to `${MEDIA_PREFIX}<mediaItemId>/<size>` and keeps the media in the
// Cache Storage API, keyed by mediaItemId + size so a rotating/expiring baseUrl
// still maps to a single entry. Once cached, an image loads with no request to
// Google.
//
// Standard service-worker rollout: the worker installs on first visit but the app
// keeps using direct Google URLs for that session (no mid-session image swap).
// From the next load on - when the page is already controlled - image URLs are the
// synthetic same-origin ones the worker serves from cache.

import { isDemoMediaUrl, resolveDemoMediaUrl } from "../../shared/wedding/demo/mediaUrls";

export const MEDIA_PREFIX = "/__gphoto__/";

// Google Photos baseUrl size/format suffixes used across the app.
export const FEED_STILL = "=w1080";
export const BLUR_BACKDROP = "=w200";
export const GALLERY_THUMB = "=w512-h512-c";
export const NOTIFICATION_THUMB = "=w96-h96-c";
export const VIDEO_STREAM = "=dv";

let ready = false;

export function registerMediaCache(): void {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;

  // Already controlled by the worker (2nd+ visit) - safe to use cached URLs from
  // the first render. On the very first visit this is null and stays that way for
  // the session; we don't listen for controllerchange so images never swap URLs
  // mid-session.
  ready = navigator.serviceWorker.controller != null;

  navigator.serviceWorker
    .register("/media-sw.js", { scope: "/" })
    .catch((err) => console.warn("mediaCache: service worker registration failed", err));
}

// Displayable URL for a media item at a given size, or null when there's no media
// yet. Falls back to the direct Google URL when the cache worker isn't controlling
// the page yet.
//
// Video streams (`=dv`) always go direct: the Cache Storage API can't usefully
// hold a cross-origin *opaque media stream* - Range requests can't be served from
// an opaque body and Safari rejects opaque responses for <video>. Their poster
// stills are cached like any other image.
export function mediaUrl(
  mediaItemId: string | null | undefined,
  baseUrl: string | null | undefined,
  suffix: string
): string | null {
  if (!baseUrl) return null;
  // Demo media are blob: object URLs - they take no suffix, and must not go through the
  // service worker (page-created blob URLs aren't reachable from its context).
  if (isDemoMediaUrl(baseUrl)) return resolveDemoMediaUrl(baseUrl, suffix);
  if (!mediaItemId || !ready || suffix === VIDEO_STREAM) return `${baseUrl}${suffix}`;
  return (
    `${MEDIA_PREFIX}${encodeURIComponent(mediaItemId)}/${encodeURIComponent(suffix)}` +
    `?u=${encodeURIComponent(baseUrl)}`
  );
}

export async function clearMediaCache(): Promise<void> {
  if (typeof caches === "undefined") return;
  const names = await caches.keys();
  await Promise.all(names.filter((n) => n.startsWith("gphoto-media")).map((n) => caches.delete(n)));
}
