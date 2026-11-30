// Mock of the Google Photos Library API calls the browser makes directly
// (frontend/src/wedding-event-app/utils/photoTokenManager.ts): raw + resumable uploads and mediaItems:batchGet.
import { DemoRequest, json, methodNotAllowed, text } from '../http';
import { newId } from '../ids';
import { demoObjectUrl } from '../mediaUrls';
import {
  DEMO_FILE_TOO_LARGE_MESSAGE,
  DEMO_VIDEO_TYPE_MESSAGE,
  isDemoFileTooLarge,
  isDemoVideoTypeRejected,
} from '../uploadRules';
import { getMedia, ingestUpload } from './shared/mediaStore';

const SESSION_PATH_PREFIX = '/v1/uploads/demo-session/';

interface UploadSession {
  mimeType: string;
  chunks: Blob[];
  received: number;
}

// Resumable sessions only live for the page's lifetime, like a real upload in progress.
const sessions = new Map<string, UploadSession>();

function hasBearer(req: DemoRequest): boolean {
  return (req.headers.get('Authorization') ?? '').startsWith('Bearer ');
}

// Backstop for the pick-time checks in checkDemoUpload (the client discards these bodies).
function rejectUpload(mimeType: string, size: number): Response | null {
  if (isDemoVideoTypeRejected(mimeType)) {
    return json(415, { error: DEMO_VIDEO_TYPE_MESSAGE });
  }
  if (isDemoFileTooLarge(size)) {
    return json(413, { error: DEMO_FILE_TOO_LARGE_MESSAGE });
  }
  return null;
}

async function handleUploadStartOrRaw(req: DemoRequest): Promise<Response> {
  const mimeType = req.headers.get('X-Goog-Upload-Content-Type') ?? 'application/octet-stream';
  const protocol = req.headers.get('X-Goog-Upload-Protocol');

  if (protocol === 'resumable' && req.headers.get('X-Goog-Upload-Command') === 'start') {
    const rawSize = Number(req.headers.get('X-Goog-Upload-Raw-Size') ?? 0);
    const rejected = rejectUpload(mimeType, rawSize);
    if (rejected) return rejected;

    const sessionId = newId();
    sessions.set(sessionId, { mimeType, chunks: [], received: 0 });
    return text(200, '', {
      'X-Goog-Upload-URL': `https://photoslibrary.googleapis.com${SESSION_PATH_PREFIX}${sessionId}`,
      'X-Goog-Upload-Chunk-Granularity': '0',
    });
  }

  const body = req.body instanceof Blob ? req.body : new Blob([]);
  const rejected = rejectUpload(mimeType, body.size);
  if (rejected) return rejected;

  const lastModified = body instanceof File ? body.lastModified : undefined;
  return text(200, await ingestUpload(body, mimeType, lastModified));
}

async function handleUploadChunk(req: DemoRequest, sessionId: string): Promise<Response> {
  const session = sessions.get(sessionId);
  if (!session) {
    return text(400, 'Unknown upload session.');
  }

  const offset = Number(req.headers.get('X-Goog-Upload-Offset') ?? -1);
  if (offset !== session.received) {
    return text(400, 'Offset mismatch.');
  }

  const chunk = req.body instanceof Blob ? req.body : new Blob([]);
  session.chunks.push(chunk);
  session.received += chunk.size;

  const command = req.headers.get('X-Goog-Upload-Command') ?? '';
  if (!command.includes('finalize')) {
    return text(200, '');
  }

  sessions.delete(sessionId);
  const blob = new Blob(session.chunks, { type: session.mimeType });
  return text(200, await ingestUpload(blob, session.mimeType));
}

async function handleBatchGet(req: DemoRequest): Promise<Response> {
  const ids = req.query.getAll('mediaItemIds');
  if (new Set(ids).size !== ids.length) {
    return json(400, { error: { message: 'Duplicate media item ids.' } });
  }

  const mediaItemResults = [];
  for (const id of ids) {
    const media = await getMedia(id);
    const baseUrl = media ? await demoObjectUrl(id) : null;
    if (!media || !baseUrl) {
      mediaItemResults.push({ mediaItemId: id, status: { code: 5, message: 'NOT_FOUND' } });
      continue;
    }
    mediaItemResults.push({
      mediaItem: {
        id,
        baseUrl,
        mimeType: media.mimeType,
        mediaMetadata: {
          creationTime: media.creationTime,
          ...(media.mimeType.startsWith('video/') ? { video: { status: 'READY' } } : {}),
        },
      },
    });
  }

  return json(200, { mediaItemResults });
}

export async function googlePhotos(req: DemoRequest): Promise<Response> {
  if (!hasBearer(req)) {
    return json(401, { error: 'Missing access token.' });
  }

  const path = req.url.pathname;

  if (path === '/v1/mediaItems:batchGet') {
    return req.method === 'GET' ? handleBatchGet(req) : methodNotAllowed();
  }
  if (path === '/v1/uploads') {
    return req.method === 'POST' ? handleUploadStartOrRaw(req) : methodNotAllowed();
  }
  if (path.startsWith(SESSION_PATH_PREFIX)) {
    return req.method === 'POST'
      ? handleUploadChunk(req, decodeURIComponent(path.slice(SESSION_PATH_PREFIX.length)))
      : methodNotAllowed();
  }

  return json(501, { error: 'Not available in the demo.' });
}
