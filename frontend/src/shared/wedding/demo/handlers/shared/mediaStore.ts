// Stand-in for Google Photos storage: uploads hold bytes until a photoPosts/guestbook
// write "batchCreates" them into a media item, mirroring Google's two-step flow.
import { normalizeToDecodableImage } from '../../../../../wedding-event-app/utils/heicToJpeg';
import { get, MediaRecord, tx, UploadRecord } from '../../db';
import { newId, nowIso } from '../../ids';

const POSTER_TIMEOUT_MS = 5000;

// Grabs a still from a video (0.1 s in) as a JPEG, or null if the browser can't decode it.
function captureVideoPoster(blob: Blob): Promise<Blob | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';

    let settled = false;
    const finish = (result: Blob | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      URL.revokeObjectURL(url);
      video.removeAttribute('src');
      video.load();
      resolve(result);
    };
    const timer = setTimeout(() => finish(null), POSTER_TIMEOUT_MS);

    video.onloadedmetadata = () => {
      video.currentTime = Math.min(0.1, Number.isFinite(video.duration) ? video.duration : 0.1);
    };
    video.onseeked = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 360;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          finish(null);
          return;
        }
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((b) => finish(b), 'image/jpeg', 0.85);
      } catch {
        finish(null);
      }
    };
    video.onerror = () => finish(null);
    video.src = url;
  });
}

// Stores raw uploaded bytes and returns an upload token. HEIC is converted to JPEG here
// (Google converts server-side); videos get a captured poster still.
export async function ingestUpload(blob: Blob, mimeType: string, lastModified?: number): Promise<string> {
  let storedBlob = blob;
  let storedMime = mimeType || blob.type || 'application/octet-stream';
  let posterBlob: Blob | null = null;

  if (storedMime === 'image/heic' || storedMime === 'image/heif') {
    try {
      const converted = await normalizeToDecodableImage(new File([blob], 'upload.heic', { type: storedMime }));
      storedBlob = converted;
      storedMime = converted.type || 'image/jpeg';
    } catch (err) {
      console.warn('demo: HEIC conversion failed; storing original bytes', err);
    }
  } else if (storedMime.startsWith('video/')) {
    posterBlob = await captureVideoPoster(blob);
  }

  const record: UploadRecord = {
    uploadToken: `demo-upload-${newId()}`,
    blob: storedBlob,
    mimeType: storedMime,
    posterBlob,
    creationTime: new Date(lastModified ?? Date.now()).toISOString(),
    createdAt: nowIso(),
  };
  await tx(['uploads'], 'readwrite', (t) => t.put('uploads', record));
  return record.uploadToken;
}

// Consumes an upload token into a media item. Unknown / already-consumed tokens -> null.
export function createMediaItemFromUpload(
  uploadToken: string,
  album: MediaRecord['album'],
  description: string,
  mediaItemId: string = `demo-media-${newId()}`
): Promise<MediaRecord | null> {
  return tx(['uploads', 'media'], 'readwrite', async (t) => {
    const upload = await t.get<UploadRecord>('uploads', uploadToken);
    if (!upload) return null;
    const media: MediaRecord = {
      mediaItemId,
      blob: upload.blob,
      mimeType: upload.mimeType,
      posterBlob: upload.posterBlob,
      creationTime: upload.creationTime,
      album,
      description,
    };
    await t.del('uploads', uploadToken);
    await t.put('media', media);
    return media;
  });
}

export function getMedia(mediaItemId: string): Promise<MediaRecord | undefined> {
  return get<MediaRecord>('media', mediaItemId);
}
