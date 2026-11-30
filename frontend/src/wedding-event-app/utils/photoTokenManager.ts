const TOKEN_STORAGE_KEY = 'google_photos_access_token';
const EXPIRY_STORAGE_KEY = 'google_photos_token_expiry';

// NOTE: Set this to the actual URL of your deployed Cloud Function
// e.g. 'https://photo_access_token-xxxxxxxx-uc.a.run.app'
export const PHOTO_ACCESS_TOKEN_URL = import.meta.env.VITE_PHOTO_ACCESS_TOKEN_URL || 'http://localhost:8080';

export async function getValidAccessToken(): Promise<string> {
    const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    const storedExpiry = localStorage.getItem(EXPIRY_STORAGE_KEY);

    // Give a 5-minute buffer before actual expiration
    const isExpired = !storedExpiry || (parseInt(storedExpiry, 10) - 300 * 1000) < Date.now();

    if (storedToken && !isExpired) {
        return storedToken;
    }

    try {
        const response = await fetch(PHOTO_ACCESS_TOKEN_URL);
        if (!response.ok) {
            throw new Error(`Failed to fetch short-lived token: ${response.statusText}`);
        }

        const data = await response.json();
        const { access_token, expires_in } = data;

        if (!access_token || !expires_in) {
            throw new Error("Invalid token response from backend");
        }

        const expiryTime = Date.now() + (expires_in * 1000);

        localStorage.setItem(TOKEN_STORAGE_KEY, access_token);
        localStorage.setItem(EXPIRY_STORAGE_KEY, expiryTime.toString());

        return access_token;

    } catch (error) {
        console.error("Error refreshing Google Photos access token", error);
        throw error;
    }
}

export interface ResolvedMediaItem {
    baseUrl: string;
    mimeType: string;
    // Google Photos video processing state: 'READY' once the =dv stream is playable,
    // 'PROCESSING' while it is still being transcoded (=dv 404s until then), or null
    // for non-video media.
    videoStatus: string | null;
}

// Resolves mediaItemIds to their (short-lived) baseUrl/mimeType directly from Google Photos,
// chunked at the mediaItems:batchGet limit of 50 ids per request.
export async function fetchMediaItemsByIds(mediaItemIds: string[]): Promise<Map<string, ResolvedMediaItem>> {
    const mediaById = new Map<string, ResolvedMediaItem>();

    // Google Photos mediaItems:batchGet rejects the whole request with 400 if the
    // same id appears twice, so de-dupe (callers often pass one id per post and the
    // same mediaItem can back several posts / notifications).
    const uniqueIds = [...new Set(mediaItemIds)];
    if (uniqueIds.length === 0) {
        return mediaById;
    }

    const token = await getValidAccessToken();
    const chunkSize = 50;

    for (let i = 0; i < uniqueIds.length; i += chunkSize) {
        const chunk = uniqueIds.slice(i, i + chunkSize);
        const params = new URLSearchParams();
        chunk.forEach((id) => params.append('mediaItemIds', id));

        const res = await fetch(
            `https://photoslibrary.googleapis.com/v1/mediaItems:batchGet?${params.toString()}`,
            { headers: { 'Authorization': `Bearer ${token}` } }
        );

        if (!res.ok) {
            console.error('Failed to batchGet media items:', await res.text());
            continue;
        }

        const data = await res.json();
        for (const result of data.mediaItemResults || []) {
            if (result.mediaItem?.id && result.mediaItem?.baseUrl) {
                mediaById.set(result.mediaItem.id, {
                    baseUrl: result.mediaItem.baseUrl,
                    mimeType: result.mediaItem.mimeType,
                    videoStatus: result.mediaItem.mediaMetadata?.video?.status ?? null
                });
            }
        }
    }

    return mediaById;
}

// Browsers frequently report an empty `file.type` for iPhone photos/Live Photos
// (HEIC/HEIF) and some videos, which makes Google Photos reject the upload.
// Fall back to guessing the content type from the file extension.
const EXTENSION_MIME_TYPES: Record<string, string> = {
    heic: 'image/heic',
    heif: 'image/heif',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    gif: 'image/gif',
    webp: 'image/webp',
    // Video containers produced by iPhone / Android cameras.
    mov: 'video/quicktime',
    mp4: 'video/mp4',
    m4v: 'video/x-m4v',
    '3gp': 'video/3gpp',
    '3gpp': 'video/3gpp',
    webm: 'video/webm',
    mkv: 'video/x-matroska',
    avi: 'video/x-msvideo',
};

export function resolveUploadContentType(file: File): string {
    if (file.type) return file.type;
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    return EXTENSION_MIME_TYPES[ext] ?? 'application/octet-stream';
}

// Phone videos (iPhone .mov / Android .mp4, often hundreds of MB, on flaky mobile
// networks) are unreliable with the one-shot "raw" upload. Use the resumable
// protocol above this size so an interrupted chunk can be retried instead of
// restarting the whole file.
const RESUMABLE_THRESHOLD_BYTES = 8 * 1024 * 1024; // 8 MB
const CHUNK_SIZE_BYTES = 8 * 1024 * 1024; // 8 MB (multiple of typical granularity)
const MAX_CHUNK_RETRIES = 4;

async function uploadRaw(file: File, contentType: string, token: string): Promise<string> {
    const res = await fetch('https://photoslibrary.googleapis.com/v1/uploads', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-type': 'application/octet-stream',
            'X-Goog-Upload-Content-Type': contentType,
            'X-Goog-Upload-Protocol': 'raw',
        },
        body: file,
    });
    if (!res.ok) throw new Error(`Failed to upload ${file.name}`);
    return res.text();
}

async function uploadResumable(
    file: File,
    contentType: string,
    token: string,
    onProgress?: (fraction: number) => void,
): Promise<string> {
    // 1. Start a resumable session.
    const startRes = await fetch('https://photoslibrary.googleapis.com/v1/uploads', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${token}`,
            'X-Goog-Upload-Command': 'start',
            'X-Goog-Upload-Content-Type': contentType,
            'X-Goog-Upload-Protocol': 'resumable',
            'X-Goog-Upload-Raw-Size': String(file.size),
        },
    });
    if (!startRes.ok) throw new Error(`Failed to start upload for ${file.name}`);

    const uploadUrl = startRes.headers.get('X-Goog-Upload-URL');
    if (!uploadUrl) throw new Error(`No resumable upload URL for ${file.name}`);
    const granularity = parseInt(startRes.headers.get('X-Goog-Upload-Chunk-Granularity') || '0', 10);
    const chunkSize = granularity > 0
        ? Math.max(granularity, Math.floor(CHUNK_SIZE_BYTES / granularity) * granularity)
        : CHUNK_SIZE_BYTES;

    // 2. Upload chunks, retrying an individual chunk on transient failure.
    let offset = 0;
    let lastText = '';
    while (offset < file.size) {
        const end = Math.min(offset + chunkSize, file.size);
        const isLast = end === file.size;
        const command = isLast ? 'upload, finalize' : 'upload';

        let attempt = 0;
        for (;;) {
            try {
                const res = await fetch(uploadUrl, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'X-Goog-Upload-Command': command,
                        'X-Goog-Upload-Offset': String(offset),
                    },
                    body: file.slice(offset, end),
                });
                if (!res.ok) throw new Error(`chunk ${offset} failed (${res.status})`);
                lastText = await res.text();
                break;
            } catch (err) {
                if (++attempt > MAX_CHUNK_RETRIES) throw err;
                await new Promise((r) => setTimeout(r, 1000 * attempt));
            }
        }

        offset = end;
        onProgress?.(offset / file.size);
    }

    return lastText;
}

// Uploads raw photo/video bytes directly to Google Photos and returns the resulting
// uploadToken, which the backend can then attach to the shared album
// (mediaItems:batchCreate). Large files use the resumable protocol for reliability
// on mobile connections.
export async function uploadPhotoBytes(
    file: File,
    onProgress?: (fraction: number) => void,
): Promise<string> {
    const token = await getValidAccessToken();
    const contentType = resolveUploadContentType(file);

    if (file.size > RESUMABLE_THRESHOLD_BYTES) {
        return uploadResumable(file, contentType, token, onProgress);
    }

    onProgress?.(0);
    const uploadToken = await uploadRaw(file, contentType, token);
    onProgress?.(1);
    return uploadToken;
}
