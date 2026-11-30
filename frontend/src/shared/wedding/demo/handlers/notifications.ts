// Ported from the former Cloud Functions backend (notifications.ts).
import { getAll, NotificationRecord, tx } from '../db';
import { bodyObject, compareIds, DemoRequest, json, methodNotAllowed, paginate, parseLimit, queryParam } from '../http';
import { isoMillis } from '../ids';
import { assertUserExists } from './shared/socialUsers';

const byCreatedAtDesc = (a: NotificationRecord, b: NotificationRecord) =>
  isoMillis(b.createdAt) - isoMillis(a.createdAt) || compareIds(b.id, a.id);

async function computeUnreadCount(recipientUserID: string): Promise<number> {
  const all = await getAll<NotificationRecord>('notifications');
  return all.filter((n) => n.recipientUserID === recipientUserID && n.read === false).length;
}

function serializeNotification(data: NotificationRecord) {
  return {
    id: data.id,
    type: data.type,
    photoPostId: data.photoPostId,
    postMediaItemId: data.postMediaItemId ?? null,
    actor: {
      id: data.actorUserID,
      name: data.actorName,
      avatarUrl: data.actorAvatarUrl ?? null,
    },
    commentText: data.commentText ?? null,
    prizeId: data.prizeId ?? null,
    prizeName: data.prizeName ?? null,
    read: data.read === true,
    createdAt: data.createdAt,
  };
}

async function handleGet(req: DemoRequest): Promise<Response> {
  const caller = await assertUserExists(queryParam(req, 'callerUserID'));
  if (caller instanceof Response) {
    return caller;
  }

  const limit = parseLimit(queryParam(req, 'limit'));
  if (limit instanceof Response) {
    return limit;
  }

  const afterRaw = queryParam(req, 'after');
  let afterMillis: number | null = null;
  if (typeof afterRaw === 'string' && afterRaw.trim().length > 0) {
    const parsed = new Date(afterRaw);
    if (Number.isNaN(parsed.getTime())) {
      return json(400, { error: 'after must be an ISO timestamp.' });
    }
    afterMillis = parsed.getTime();
  }

  const all = await getAll<NotificationRecord>('notifications');
  let mine = all.filter((n) => n.recipientUserID === caller.id).sort(byCreatedAtDesc);

  let notifications: NotificationRecord[];
  let nextPageToken: string | null = null;
  if (afterMillis !== null) {
    // Lightweight poll: only notifications newer than `after`. pageToken is ignored.
    mine = mine.filter((n) => isoMillis(n.createdAt) > afterMillis);
    notifications = mine.slice(0, limit);
  } else {
    let cursor: NotificationRecord | undefined;
    const pageToken = queryParam(req, 'pageToken');
    if (typeof pageToken === 'string' && pageToken.trim().length > 0) {
      cursor = all.find((n) => n.id === pageToken);
      if (!cursor) {
        return json(400, { error: 'Invalid pageToken.' });
      }
    }
    const result = paginate(mine, byCreatedAtDesc, cursor, limit);
    notifications = result.page;
    nextPageToken = result.nextPageToken;
  }

  return json(200, {
    notifications: notifications.map(serializeNotification),
    nextPageToken,
    unreadCount: await computeUnreadCount(caller.id),
  });
}

async function handlePost(req: DemoRequest): Promise<Response> {
  const { callerUserID, ids, all } = bodyObject(req);

  const caller = await assertUserExists(callerUserID);
  if (caller instanceof Response) {
    return caller;
  }

  const hasIds = Array.isArray(ids) && ids.length > 0;
  const hasAll = all === true;
  if (hasIds === hasAll) {
    return json(400, { error: 'Exactly one of ids (non-empty) or all: true must be provided.' });
  }

  const requestedIds = hasIds
    ? new Set((ids as unknown[]).filter((v): v is string => typeof v === 'string' && v.length > 0))
    : null;

  const updated = await tx(['notifications'], 'readwrite', async (t) => {
    const rows = await t.getAll<NotificationRecord>('notifications');
    const toUpdate = rows.filter(
      (n) => n.recipientUserID === caller.id && n.read !== true && (!requestedIds || requestedIds.has(n.id))
    );
    for (const n of toUpdate) {
      await t.put('notifications', { ...n, read: true });
    }
    return toUpdate.length;
  });

  return json(200, { updated, unreadCount: await computeUnreadCount(caller.id) });
}

export async function notifications(req: DemoRequest): Promise<Response> {
  if (req.method === 'GET') return handleGet(req);
  if (req.method === 'POST') return handlePost(req);
  return methodNotAllowed();
}
