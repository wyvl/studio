// Ported from the former Cloud Functions backend (guestbook.ts).
// Deviation: downloadUrl is the bare object URL (a blob URL can't take the `=d` suffix).
import { get, getAll, GuestbookMessageRecord, tx } from '../db';
import { bodyObject, compareIds, DemoRequest, json, methodNotAllowed, paginate, parseLimit, queryParam } from '../http';
import { isoMillis, newId, nowIso } from '../ids';
import { demoObjectUrl } from '../mediaUrls';
import { buildFromDisplayName } from './shared/guestNames';
import { createMediaItemFromUpload, getMedia } from './shared/mediaStore';
import {
  assertUserExists,
  assertUserHasPermission,
  getUserDocIfExists,
  getUserIfExists,
  ResolvedUser,
} from './shared/socialUsers';

const byCreatedAtDesc = (a: GuestbookMessageRecord, b: GuestbookMessageRecord) =>
  isoMillis(b.createdAt) - isoMillis(a.createdAt) || compareIds(b.id, a.id);

async function addUploadTokenToAlbum(uploadToken: string, description: string) {
  const mediaItem = await createMediaItemFromUpload(uploadToken, 'guestbook', description);
  if (!mediaItem) {
    throw new Error('Failed to save photo.');
  }
  return { id: mediaItem.mediaItemId, baseUrl: await demoObjectUrl(mediaItem.mediaItemId), mimeType: mediaItem.mimeType };
}

async function resolveMedia(mediaItemId: string): Promise<{ baseUrl: string | null; mimeType: string | null }> {
  const media = await getMedia(mediaItemId);
  if (!media) return { baseUrl: null, mimeType: null };
  return { baseUrl: await demoObjectUrl(mediaItemId), mimeType: media.mimeType };
}

// Returns the resolved writers, or the 400 Response.
async function resolveAndValidateFromUserIDs(fromUserIDs: unknown): Promise<ResolvedUser[] | Response> {
  if (!Array.isArray(fromUserIDs) || fromUserIDs.length === 0) {
    return json(400, { error: 'fromUserIDs is required and must be non-empty.' });
  }

  const deduped = [...new Set(fromUserIDs.filter((v): v is string => typeof v === 'string'))];
  const resolved = await Promise.all(deduped.map((id) => getUserIfExists(id)));

  const unknown = deduped.filter((_, i) => !resolved[i]);
  if (unknown.length > 0) {
    return json(400, { error: `Some fromUserIDs do not exist: ${unknown.join(', ')}` });
  }

  return resolved as ResolvedUser[];
}

async function isWriter(callerId: string, existing: GuestbookMessageRecord) {
  const existingFromUserIDs = existing.fromUserIDs || [];
  const callerDoc = await getUserDocIfExists(callerId);
  const callerRelatedUserIDs = callerDoc?.relatedUserIDs ?? [];
  return {
    callerDoc,
    isWriter:
      existingFromUserIDs.includes(callerId) ||
      callerRelatedUserIDs.some((relatedID) => existingFromUserIDs.includes(relatedID)),
  };
}

async function handleGet(req: DemoRequest): Promise<Response> {
  const callerUserID = queryParam(req, 'callerUserID');
  const includeDownloadUrls = queryParam(req, 'includeDownloadUrls') === 'true';

  const caller = includeDownloadUrls
    ? await assertUserHasPermission(callerUserID, 'canDownloadGuestbookPhotos')
    : await assertUserExists(callerUserID);
  if (caller instanceof Response) {
    return caller;
  }

  const limit = parseLimit(queryParam(req, 'limit'));
  if (limit instanceof Response) {
    return limit;
  }

  const all = await getAll<GuestbookMessageRecord>('guestbookMessages');
  const sorted = [...all].sort(byCreatedAtDesc);

  let cursor: GuestbookMessageRecord | undefined;
  const pageToken = queryParam(req, 'pageToken');
  if (typeof pageToken === 'string' && pageToken.trim().length > 0) {
    cursor = all.find((m) => m.id === pageToken);
    if (!cursor) {
      return json(400, { error: 'Invalid pageToken.' });
    }
  }

  const { page, nextPageToken } = paginate(sorted, byCreatedAtDesc, cursor, limit);

  const mediaById = new Map<string, { baseUrl: string | null; mimeType: string | null }>();
  for (const id of new Set(page.map((d) => d.mediaItemId).filter(Boolean))) {
    mediaById.set(id, await resolveMedia(id));
  }

  const allFromUserIDs = [...new Set(page.flatMap((d) => d.fromUserIDs || []))];
  const userById = new Map(
    (await Promise.all(allFromUserIDs.map((id) => getUserIfExists(id))))
      .filter((u): u is ResolvedUser => u !== null)
      .map((u) => [u.id, u] as const)
  );

  const messages = page.map((d) => {
    const media = mediaById.get(d.mediaItemId);
    return {
      id: d.id,
      text: d.text,
      from: d.from,
      fromUsers: (d.fromUserIDs || []).map((id) => userById.get(id)).filter((u): u is ResolvedUser => u !== undefined),
      mediaItemId: d.mediaItemId ?? null,
      baseUrl: media?.baseUrl ?? null,
      mediaType: media?.mimeType ?? null,
      ...(includeDownloadUrls ? { downloadUrl: media?.baseUrl ?? null } : {}),
      createdAt: d.createdAt,
    };
  });

  return json(200, { messages, nextPageToken });
}

async function handlePost(req: DemoRequest): Promise<Response> {
  const { callerUserID, text, fromUserIDs, uploadToken } = bodyObject(req);

  const caller = await assertUserExists(callerUserID);
  if (caller instanceof Response) {
    return caller;
  }

  if (typeof text !== 'string' || text.trim().length === 0) {
    return json(400, { error: 'Message text is required.' });
  }

  const fromUsers = await resolveAndValidateFromUserIDs(fromUserIDs);
  if (fromUsers instanceof Response) {
    return fromUsers;
  }

  if (typeof uploadToken !== 'string' || uploadToken.trim().length === 0) {
    return json(400, { error: 'A photo is required.' });
  }

  const trimmedText = text.trim();
  const from = buildFromDisplayName(fromUsers.map((u) => u.name));
  const mediaItem = await addUploadTokenToAlbum(uploadToken, `Guestbook message from ${from}`);

  const record: GuestbookMessageRecord = {
    id: newId(),
    text: trimmedText,
    fromUserIDs: fromUsers.map((u) => u.id),
    from,
    mediaItemId: mediaItem.id,
    createdAt: nowIso(),
    updatedAt: null,
  };
  await tx(['guestbookMessages'], 'readwrite', (t) => t.put('guestbookMessages', record));

  return json(200, {
    id: record.id,
    text: trimmedText,
    from,
    fromUsers,
    mediaItemId: mediaItem.id,
    baseUrl: mediaItem.baseUrl,
    mediaType: mediaItem.mimeType,
    createdAt: nowIso(),
  });
}

async function handlePut(req: DemoRequest): Promise<Response> {
  const { id, callerUserID, text, fromUserIDs, uploadToken } = bodyObject(req);

  if (typeof id !== 'string' || id.trim().length === 0) {
    return json(400, { error: 'Message id is required.' });
  }

  const caller = await assertUserExists(callerUserID);
  if (caller instanceof Response) {
    return caller;
  }

  if (typeof text !== 'string' || text.trim().length === 0) {
    return json(400, { error: 'Message text is required.' });
  }

  const fromUsers = await resolveAndValidateFromUserIDs(fromUserIDs);
  if (fromUsers instanceof Response) {
    return fromUsers;
  }

  const existing = await get<GuestbookMessageRecord>('guestbookMessages', id);
  if (!existing) {
    return json(404, { error: 'Message not found.' });
  }

  if (!(await isWriter(caller.id, existing)).isWriter) {
    return json(403, { error: 'You can only edit messages you are a writer on.' });
  }

  const trimmedText = text.trim();
  const from = buildFromDisplayName(fromUsers.map((u) => u.name));
  let mediaItemId = existing.mediaItemId;
  let baseUrl: string | null = null;
  let mediaType: string | null = null;

  if (typeof uploadToken === 'string' && uploadToken.trim().length > 0) {
    const mediaItem = await addUploadTokenToAlbum(uploadToken, `Guestbook message from ${from} (edited)`);
    mediaItemId = mediaItem.id;
    baseUrl = mediaItem.baseUrl;
    mediaType = mediaItem.mimeType;
  }

  await tx(['guestbookMessages'], 'readwrite', async (t) => {
    const current = (await t.get<GuestbookMessageRecord>('guestbookMessages', id)) ?? existing;
    await t.put('guestbookMessages', {
      ...current,
      text: trimmedText,
      fromUserIDs: fromUsers.map((u) => u.id),
      from,
      mediaItemId,
      updatedAt: nowIso(),
    } satisfies GuestbookMessageRecord);
  });

  if (!baseUrl) {
    // Photo wasn't replaced - resolve a fresh baseUrl for the existing media item.
    const media = await resolveMedia(mediaItemId);
    baseUrl = media.baseUrl;
    mediaType = media.mimeType;
  }

  return json(200, { id, text: trimmedText, from, fromUsers, mediaItemId, baseUrl, mediaType });
}

async function handleDelete(req: DemoRequest): Promise<Response> {
  const { id, callerUserID } = bodyObject(req);

  if (typeof id !== 'string' || id.trim().length === 0) {
    return json(400, { error: 'Message id is required.' });
  }

  const caller = await assertUserExists(callerUserID);
  if (caller instanceof Response) {
    return caller;
  }

  const existing = await get<GuestbookMessageRecord>('guestbookMessages', id);
  if (!existing) {
    return json(404, { error: 'Message not found.' });
  }

  const { callerDoc, isWriter: writer } = await isWriter(caller.id, existing);
  const canModerate = (callerDoc?.permissions ?? []).includes('canDeleteGuestbookMessage');

  if (!writer && !canModerate) {
    return json(403, { error: 'You are not allowed to delete this message.' });
  }

  await tx(['guestbookMessages'], 'readwrite', (t) => t.del('guestbookMessages', id));
  return json(200, { id });
}

export async function guestbook(req: DemoRequest): Promise<Response> {
  if (req.method === 'GET') return handleGet(req);
  if (req.method === 'POST') return handlePost(req);
  if (req.method === 'PUT') return handlePut(req);
  if (req.method === 'DELETE') return handleDelete(req);
  return methodNotAllowed();
}
