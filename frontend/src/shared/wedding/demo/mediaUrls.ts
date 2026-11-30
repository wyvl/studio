import { get, MediaRecord } from './db';

// Demo media is served as object URLs over blobs stored in IndexedDB. A blob URL can't
// take a Google size suffix, so mediaUrl() routes them here instead of appending one.

const VIDEO_STREAM_SUFFIX = '=dv';
const DOWNLOAD_SUFFIX = '=d';

// Memoized per mediaItemId for the life of the page, so repeated resolves return the
// same URL and nothing leaks.
const urlById = new Map<string, Promise<string | null>>();
// Video object URL -> its captured poster still.
const posterByUrl = new Map<string, string>();
const createdUrls: string[] = [];

export function demoObjectUrl(mediaItemId: string): Promise<string | null> {
  let pending = urlById.get(mediaItemId);
  if (!pending) {
    pending = get<MediaRecord>('media', mediaItemId).then((media) => {
      if (!media) {
        urlById.delete(mediaItemId);
        return null;
      }
      const url = URL.createObjectURL(media.blob);
      createdUrls.push(url);
      if (media.posterBlob) {
        const posterUrl = URL.createObjectURL(media.posterBlob);
        createdUrls.push(posterUrl);
        posterByUrl.set(url, posterUrl);
      }
      return url;
    });
    pending.catch(() => urlById.delete(mediaItemId));
    urlById.set(mediaItemId, pending);
  }
  return pending;
}

export function isDemoMediaUrl(url: string): boolean {
  return url.startsWith('blob:');
}

// Streams and downloads use the bytes as-is; any still size maps to the video's poster
// (if one was captured), otherwise the image itself.
export function resolveDemoMediaUrl(baseUrl: string, suffix: string): string {
  if (suffix === VIDEO_STREAM_SUFFIX || suffix === DOWNLOAD_SUFFIX) return baseUrl;
  return posterByUrl.get(baseUrl) ?? baseUrl;
}

export function revokeAllDemoObjectUrls(): void {
  createdUrls.splice(0).forEach((url) => URL.revokeObjectURL(url));
  urlById.clear();
  posterByUrl.clear();
}
