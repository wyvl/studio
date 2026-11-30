// Maps an intercepted request to its demo handler by host + first path segment.
import { demoReady } from './bootstrap';
import { DEMO_API_HOST } from './config';
import { guestbook } from './handlers/guestbook';
import { googlePhotos } from './handlers/googlePhotos';
import { hashTags } from './handlers/hashTags';
import { infoReads } from './handlers/infoReads';
import { invitations } from './handlers/invitations';
import { notifications } from './handlers/notifications';
import { photoAccessToken } from './handlers/photoAccessToken';
import { photoComments } from './handlers/photoComments';
import { photoLikes } from './handlers/photoLikes';
import { photoPosts } from './handlers/photoPosts';
import { photoVotes } from './handlers/photoVotes';
import { rsvp } from './handlers/rsvp';
import { stories } from './handlers/stories';
import { users } from './handlers/users';
import { delay, DemoHandler, DemoRequest, json, noContent } from './http';

// The hardcoded production host in invitation.ts / rsvp.ts / RSVPTab.tsx is caught too.
const FUNCTION_HOSTS = new Set([DEMO_API_HOST, 'us-central1-demo.cloudfunctions.net']);
const GOOGLE_PHOTOS_HOST = 'photoslibrary.googleapis.com';

const FUNCTIONS: Record<string, DemoHandler> = {
  photo_access_token: photoAccessToken,
  guestbook,
  info_reads: infoReads,
  stories,
  hashTags,
  users,
  photoPosts,
  photoLikes,
  photoComments,
  photoVotes,
  notifications,
  invitations,
  rsvp,
};

const STORAGE_FULL_MESSAGE = 'Demo storage is full. Reset the demo from the Profile tab.';

function resolveHandler(url: URL): DemoHandler | null | undefined {
  if (url.hostname === GOOGLE_PHOTOS_HOST) {
    return googlePhotos;
  }
  if (FUNCTION_HOSTS.has(url.hostname)) {
    const fn = url.pathname.split('/').filter(Boolean)[0] ?? '';
    return FUNCTIONS[fn] ?? null;
  }
  return undefined;
}

async function run(handler: DemoHandler | null, req: DemoRequest): Promise<Response> {
  let response: Response;
  try {
    if (req.method === 'OPTIONS') {
      response = noContent();
    } else if (!handler) {
      response = json(501, { error: 'Not available in the demo.' });
    } else {
      await demoReady;
      response = await handler(req);
    }
  } catch (err) {
    console.error('demo handler failed:', err);
    const isQuota = err instanceof DOMException && err.name === 'QuotaExceededError';
    response = json(500, { error: isQuota ? STORAGE_FULL_MESSAGE : err instanceof Error ? err.message : String(err) });
  }
  await delay();
  return response;
}

// Returns the mocked response, or null when the request isn't for a mocked host.
export function routeDemoRequest(req: DemoRequest): Promise<Response> | null {
  const handler = resolveHandler(req.url);
  if (handler === undefined) {
    return null;
  }
  return run(handler, req);
}

export function isDemoHost(url: URL): boolean {
  return url.hostname === GOOGLE_PHOTOS_HOST || FUNCTION_HOSTS.has(url.hostname);
}
