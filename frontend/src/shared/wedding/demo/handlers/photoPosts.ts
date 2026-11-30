// Ported from the former Cloud Functions backend (photoPosts.ts).
// The mentionedUserIDHashTagPairs array isn't stored; the pair filter is computed in memory.
import { get, getAll, HashTagRecord, PhotoLikeRecord, PhotoPostRecord, tx } from '../db';
import { bodyObject, compareIds, DemoRequest, json, methodNotAllowed, paginate, parseLimit, queryParam } from '../http';
import { isoMillis, newId } from '../ids';
import { createMediaItemFromUpload } from './shared/mediaStore';
import { pushNotification } from './shared/pushNotification';
import { assertUserExists, assertUserHasPermission, getUserIfExists } from './shared/socialUsers';

const VALID_SORTS = ['uploadedAtDesc', 'mediaCreationTimeAsc'] as const;
type PhotoPostsSort = (typeof VALID_SORTS)[number];

function parseCommaSeparated(value: string | undefined, lowercase: boolean): string[] {
  if (!value) {
    return [];
  }
  const parts = value.split(',').map((v) => v.trim()).filter(Boolean);
  const normalized = lowercase ? parts.map((v) => v.toLowerCase()) : parts;
  return [...new Set(normalized)];
}

export function serializePost(d: PhotoPostRecord, avatarUrl: string | null, likedByCallerUserID: boolean) {
  return {
    id: d.id,
    mediaItemId: d.mediaItemId,
    uploadedByUser: {
      id: d.uploadedByUserID,
      name: d.uploadedByName,
      avatarUrl,
    },
    mentionedUserIDs: d.mentionedUserIDs || [],
    hashTags: d.hashTags || [],
    likeCount: d.likeCount ?? 0,
    likedByCallerUserID,
    commentCount: d.commentCount ?? 0,
    uploadedAt: d.uploadedAt,
    mediaCreationTime: d.mediaCreationTime ?? d.uploadedAt ?? new Date(0).toISOString(),
  };
}

function sortComparator(sort: PhotoPostsSort) {
  // Ties break on id in the primary sort's direction (Firestore's implicit __name__ order).
  if (sort === 'mediaCreationTimeAsc') {
    return (a: PhotoPostRecord, b: PhotoPostRecord) =>
      isoMillis(a.mediaCreationTime) - isoMillis(b.mediaCreationTime) || compareIds(a.id, b.id);
  }
  return (a: PhotoPostRecord, b: PhotoPostRecord) =>
    isoMillis(b.uploadedAt) - isoMillis(a.uploadedAt) || compareIds(b.id, a.id);
}

async function validateMentionsAndHashTags(mentioned: string[], tags: string[]): Promise<Response | null> {
  const mentionedResolved = await Promise.all(mentioned.map((id) => getUserIfExists(id)));
  const unknownMentioned = mentioned.filter((_, i) => !mentionedResolved[i]);

  const hashTagDocs = await Promise.all(tags.map((tag) => get<HashTagRecord>('hashTags', tag)));
  const unknownHashTags = tags.filter((_, i) => !hashTagDocs[i]);

  if (unknownMentioned.length > 0 || unknownHashTags.length > 0) {
    return json(400, {
      error: 'Some mentionedUserIDs/hashTags do not exist.',
      unknownMentionedUserIDs: unknownMentioned,
      unknownHashTags,
    });
  }
  return null;
}

function dedupeStrings(raw: unknown): string[] {
  const list: unknown[] = Array.isArray(raw) ? raw : [];
  return [...new Set(list.filter((v): v is string => typeof v === 'string'))];
}

function dedupeHashTags(raw: unknown): string[] {
  const list: unknown[] = Array.isArray(raw) ? raw : [];
  return [...new Set(list.filter((v): v is string => typeof v === 'string').map((v) => v.trim().toLowerCase()))];
}

async function handleGetSingle(req: DemoRequest, singleId: string): Promise<Response> {
  const callerUserID = queryParam(req, 'callerUserID');
  const post = await get<PhotoPostRecord>('photoPosts', singleId);
  if (!post) {
    return json(404, { error: 'Post not found.' });
  }

  const uploader = await getUserIfExists(post.uploadedByUserID);

  let liked = false;
  if (typeof callerUserID === 'string' && callerUserID.trim().length > 0) {
    liked = Boolean(await get<PhotoLikeRecord>('photoLikes', `${singleId}_${callerUserID}`));
  }

  return json(200, serializePost(post, uploader?.avatarUrl ?? null, liked));
}

async function handleGetList(req: DemoRequest): Promise<Response> {
  const callerUserID = queryParam(req, 'callerUserID');
  const mentionedUserIDs = parseCommaSeparated(queryParam(req, 'mentionedUserIDs'), false).slice(0, 30);
  const hashTags = parseCommaSeparated(queryParam(req, 'hashTags'), true).slice(0, 30);

  const limit = parseLimit(queryParam(req, 'limit'));
  if (limit instanceof Response) {
    return limit;
  }

  if (mentionedUserIDs.length > 0 && hashTags.length > 0 && mentionedUserIDs.length * hashTags.length > 30) {
    return json(400, {
      error: 'mentionedUserIDs x hashTags produces too many combinations (max 30). Narrow either filter and retry.',
    });
  }

  const pageToken = queryParam(req, 'pageToken');

  const sortRaw = queryParam(req, 'sort');
  if (sortRaw !== undefined && !VALID_SORTS.includes(sortRaw as PhotoPostsSort)) {
    return json(400, { error: `sort must be one of: ${VALID_SORTS.join(', ')}.` });
  }
  const sort: PhotoPostsSort = (sortRaw as PhotoPostsSort) || 'uploadedAtDesc';

  const all = await getAll<PhotoPostRecord>('photoPosts');

  let filtered = all;
  if (mentionedUserIDs.length > 0 && hashTags.length > 0) {
    filtered = all.filter((p) =>
      mentionedUserIDs.some((u) => p.mentionedUserIDs.includes(u)) && hashTags.some((h) => p.hashTags.includes(h))
    );
  } else if (hashTags.length > 0) {
    filtered = all.filter((p) => hashTags.some((h) => p.hashTags.includes(h)));
  } else if (mentionedUserIDs.length > 0) {
    filtered = all.filter((p) => mentionedUserIDs.some((u) => p.mentionedUserIDs.includes(u)));
  }

  const compare = sortComparator(sort);
  filtered.sort(compare);

  let cursor: PhotoPostRecord | undefined;
  if (typeof pageToken === 'string' && pageToken.trim().length > 0) {
    cursor = all.find((p) => p.id === pageToken);
    if (!cursor) {
      return json(400, { error: 'Invalid pageToken.' });
    }
  }

  const { page, nextPageToken } = paginate(filtered, compare, cursor, limit);

  const uploaderIDs = [...new Set(page.map((d) => d.uploadedByUserID).filter(Boolean))];
  const uploaders = await Promise.all(uploaderIDs.map((id) => getUserIfExists(id)));
  const avatarByUploaderID = new Map(
    uploaders.filter((u): u is NonNullable<typeof u> => u !== null).map((u) => [u.id, u.avatarUrl])
  );

  const likedPostIDs = new Set<string>();
  if (typeof callerUserID === 'string' && callerUserID.trim().length > 0 && page.length > 0) {
    const likes = await getAll<PhotoLikeRecord>('photoLikes');
    const likeIds = new Set(likes.map((l) => l.id));
    page.forEach((d) => {
      if (likeIds.has(`${d.id}_${callerUserID}`)) likedPostIDs.add(d.id);
    });
  }

  const photoPosts = page.map((d) =>
    serializePost(d, avatarByUploaderID.get(d.uploadedByUserID) ?? null, likedPostIDs.has(d.id))
  );

  return json(200, { photoPosts, nextPageToken });
}

async function handlePost(req: DemoRequest): Promise<Response> {
  const body = bodyObject(req);
  const { callerUserID, uploadedByUserID } = body;

  const caller = await assertUserExists(callerUserID);
  if (caller instanceof Response) {
    return caller;
  }

  const uploadedByUser = await getUserIfExists(uploadedByUserID);
  if (!uploadedByUser) {
    return json(400, { error: 'uploadedByUserID does not resolve to an existing user.' });
  }

  if (!Array.isArray(body.posts)) {
    return json(400, { error: 'posts must be an array.' });
  }
  const rawPosts: unknown[] = body.posts;

  if (rawPosts.length === 0) {
    return json(400, { error: 'At least one photo is required.' });
  }
  if (rawPosts.length > 50) {
    return json(400, { error: 'At most 50 photos can be posted in one request.' });
  }

  const normalized: { uploadToken: string; mentioned: string[]; hashTags: string[] }[] = [];
  for (const entry of rawPosts) {
    const e = entry && typeof entry === 'object' ? (entry as Record<string, unknown>) : {};
    const uploadToken = e.uploadToken;
    if (typeof uploadToken !== 'string' || uploadToken.trim().length === 0) {
      return json(400, { error: 'A photo is required for every post.' });
    }
    normalized.push({
      uploadToken: uploadToken.trim(),
      mentioned: dedupeStrings(e.mentionedUserIDs),
      hashTags: dedupeHashTags(e.hashTags),
    });
  }

  const invalid = await validateMentionsAndHashTags(
    [...new Set(normalized.flatMap((n) => n.mentioned))],
    [...new Set(normalized.flatMap((n) => n.hashTags))]
  );
  if (invalid) {
    return invalid;
  }

  const description = `Photo post by ${uploadedByUser.name}`;
  const created = [];
  for (const n of normalized) {
    created.push(await createMediaItemFromUpload(n.uploadToken, 'wedding', description));
  }

  // The feed is uploadedAt-desc; give the first entry the newest timestamp so the feed
  // shows them in selection order.
  const baseMillis = Date.now();
  const responses: (ReturnType<typeof serializePost> | null)[] = [];
  let failedCount = 0;

  for (let i = 0; i < normalized.length; i++) {
    const n = normalized[i];
    const mediaItem = created[i];
    if (!mediaItem) {
      failedCount++;
      responses.push(null);
      continue;
    }

    const uploadedAt = new Date(baseMillis + (normalized.length - 1 - i)).toISOString();
    const creationMs = isoMillis(mediaItem.creationTime);
    const mediaCreationTime = creationMs > 0 ? new Date(creationMs).toISOString() : uploadedAt;

    const record: PhotoPostRecord = {
      id: newId(),
      mediaItemId: mediaItem.mediaItemId,
      uploadedByUserID: uploadedByUser.id,
      uploadedByName: uploadedByUser.name,
      mentionedUserIDs: n.mentioned,
      hashTags: n.hashTags,
      likeCount: 0,
      commentCount: 0,
      uploadedAt,
      mediaCreationTime,
    };
    await tx(['photoPosts'], 'readwrite', (t) => t.put('photoPosts', record));

    await pushNotification({
      kind: 'mention',
      photoPostId: record.id,
      mentionedUserIDs: n.mentioned,
      actor: caller,
    });

    responses.push(serializePost(record, uploadedByUser.avatarUrl, false));
  }

  if (responses.every((r) => r === null)) {
    return json(503, { error: 'Failed to save photos. Please try again.' });
  }

  return json(200, { photoPosts: responses, failedCount });
}

async function handlePut(req: DemoRequest): Promise<Response> {
  const { id, callerUserID, mentionedUserIDs, hashTags } = bodyObject(req);

  if (typeof id !== 'string' || id.trim().length === 0) {
    return json(400, { error: 'Post id is required.' });
  }

  const caller = await assertUserHasPermission(callerUserID, 'canEditPost');
  if (caller instanceof Response) {
    return caller;
  }

  const dedupedMentioned = dedupeStrings(mentionedUserIDs);
  const dedupedHashTags = dedupeHashTags(hashTags);

  const existing = await get<PhotoPostRecord>('photoPosts', id);
  if (!existing) {
    return json(404, { error: 'Post not found.' });
  }

  const invalid = await validateMentionsAndHashTags(dedupedMentioned, dedupedHashTags);
  if (invalid) {
    return invalid;
  }

  const updated = await tx(['photoPosts'], 'readwrite', async (t) => {
    const current = await t.get<PhotoPostRecord>('photoPosts', id);
    const next = { ...(current ?? existing), mentionedUserIDs: dedupedMentioned, hashTags: dedupedHashTags };
    await t.put('photoPosts', next);
    return next;
  });

  await pushNotification({
    kind: 'mention',
    photoPostId: id,
    mentionedUserIDs: dedupedMentioned,
    previouslyMentionedUserIDs: existing.mentionedUserIDs ?? [],
    actor: caller,
  });

  const uploader = await getUserIfExists(existing.uploadedByUserID);
  return json(200, serializePost(updated, uploader?.avatarUrl ?? null, false));
}

async function handleDelete(req: DemoRequest): Promise<Response> {
  const { id, callerUserID } = bodyObject(req);

  if (typeof id !== 'string' || id.trim().length === 0) {
    return json(400, { error: 'Post id is required.' });
  }

  const canEdit = await assertUserHasPermission(callerUserID, 'canEditPost');
  if (canEdit instanceof Response) {
    return canEdit;
  }
  const canDelete = await assertUserHasPermission(callerUserID, 'canDeletePost');
  if (canDelete instanceof Response) {
    return canDelete;
  }

  // Cascade in one transaction. The media blob is kept (the real backend never deletes
  // Google media), so notification thumbnails for a deleted post keep working.
  const dependents = ['photoLikes', 'photoComments', 'stories', 'prizeVoteTallies', 'photoVotes'] as const;
  const found = await tx(['photoPosts', ...dependents], 'readwrite', async (t) => {
    if (!(await t.get<PhotoPostRecord>('photoPosts', id))) {
      return false;
    }
    for (const store of dependents) {
      const rows = await t.getAll<{ id: string; photoPostId: string | null }>(store);
      for (const row of rows) {
        if (row.photoPostId === id) {
          await t.del(store, row.id);
        }
      }
    }
    await t.del('photoPosts', id);
    return true;
  });

  if (!found) {
    return json(404, { error: 'Post not found.' });
  }
  return json(200, { id });
}

export async function photoPosts(req: DemoRequest): Promise<Response> {
  if (req.method === 'GET') {
    // Path-style single-post fetch: GET {PHOTO_POSTS_URL}/{id}.
    const pathSegments = req.url.pathname.split('/').map((s) => s.trim()).filter(Boolean);
    if (pathSegments[0] === 'photoPosts') {
      pathSegments.shift();
    }
    const singleId = pathSegments.length > 0 ? decodeURIComponent(pathSegments[pathSegments.length - 1]).trim() : '';
    return singleId ? handleGetSingle(req, singleId) : handleGetList(req);
  }
  if (req.method === 'POST') return handlePost(req);
  if (req.method === 'PUT') return handlePut(req);
  if (req.method === 'DELETE') return handleDelete(req);
  return methodNotAllowed();
}
