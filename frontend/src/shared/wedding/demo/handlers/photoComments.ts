// Ported from the former Cloud Functions backend (photoComments.ts).
import { get, getAll, PhotoCommentRecord, PhotoPostRecord, tx } from '../db';
import { bodyObject, compareIds, DemoRequest, json, methodNotAllowed, paginate, parseLimit, queryParam } from '../http';
import { isoMillis, newId, nowIso } from '../ids';
import { pushNotification } from './shared/pushNotification';
import { assertUserExists, getUserIfExists, ResolvedUser } from './shared/socialUsers';

const byCreatedAtAsc = (a: PhotoCommentRecord, b: PhotoCommentRecord) =>
  isoMillis(a.createdAt) - isoMillis(b.createdAt) || compareIds(a.id, b.id);

async function handleGet(req: DemoRequest): Promise<Response> {
  const photoPostId = queryParam(req, 'photoPostId');
  if (typeof photoPostId !== 'string' || photoPostId.trim().length === 0) {
    return json(400, { error: 'photoPostId is required.' });
  }

  const limit = parseLimit(queryParam(req, 'limit'));
  if (limit instanceof Response) {
    return limit;
  }

  if (!(await get<PhotoPostRecord>('photoPosts', photoPostId))) {
    return json(404, { error: 'Photo post not found.' });
  }

  const all = await getAll<PhotoCommentRecord>('photoComments');
  const sorted = all.filter((c) => c.photoPostId === photoPostId).sort(byCreatedAtAsc);

  let cursor: PhotoCommentRecord | undefined;
  const pageToken = queryParam(req, 'pageToken');
  if (typeof pageToken === 'string' && pageToken.trim().length > 0) {
    cursor = all.find((c) => c.id === pageToken);
    if (!cursor) {
      return json(400, { error: 'Invalid pageToken.' });
    }
  }

  const { page, nextPageToken } = paginate(sorted, byCreatedAtAsc, cursor, limit);

  const authorIDs = [...new Set(page.map((d) => d.userID).filter(Boolean))];
  const authors = await Promise.all(authorIDs.map((id) => getUserIfExists(id)));
  const authorByID = new Map(authors.filter((u): u is ResolvedUser => u !== null).map((u) => [u.id, u]));

  const comments = page.map((d) => ({
    id: d.id,
    author: authorByID.get(d.userID) ?? { id: d.userID, name: d.authorName, avatarUrl: null },
    text: d.text,
    createdAt: d.createdAt,
  }));

  return json(200, { comments, nextPageToken });
}

async function handlePost(req: DemoRequest): Promise<Response> {
  const { callerUserID, photoPostId, text } = bodyObject(req);

  const caller = await assertUserExists(callerUserID);
  if (caller instanceof Response) {
    return caller;
  }

  if (typeof photoPostId !== 'string' || photoPostId.trim().length === 0) {
    return json(400, { error: 'photoPostId is required.' });
  }

  if (typeof text !== 'string' || text.trim().length === 0) {
    return json(400, { error: 'Comment text is required.' });
  }

  const trimmedText = text.trim();
  const commentId = newId();

  const result = await tx(['photoPosts', 'photoComments'], 'readwrite', async (t) => {
    const post = await t.get<PhotoPostRecord>('photoPosts', photoPostId);
    if (!post) {
      return { notFound: true as const, commentCount: 0 };
    }
    const commentCount = (post.commentCount ?? 0) + 1;
    await t.put('photoComments', {
      id: commentId,
      photoPostId,
      userID: caller.id,
      authorName: caller.name,
      text: trimmedText,
      createdAt: nowIso(),
    } satisfies PhotoCommentRecord);
    await t.put('photoPosts', { ...post, commentCount });
    return { notFound: false as const, commentCount };
  });

  if (result.notFound) {
    return json(404, { error: 'Photo post not found.' });
  }

  await pushNotification({
    kind: 'comment',
    photoPostId,
    commentId,
    commentText: trimmedText,
    actor: caller,
  });

  return json(200, {
    id: commentId,
    photoPostId,
    author: { id: caller.id, name: caller.name, avatarUrl: caller.avatarUrl },
    text: trimmedText,
    createdAt: nowIso(),
    commentCount: result.commentCount,
  });
}

async function handleDelete(req: DemoRequest): Promise<Response> {
  const { id, callerUserID } = bodyObject(req);

  if (typeof id !== 'string' || id.trim().length === 0) {
    return json(400, { error: 'id is required.' });
  }

  const caller = await assertUserExists(callerUserID);
  if (caller instanceof Response) {
    return caller;
  }

  const result = await tx(['photoPosts', 'photoComments'], 'readwrite', async (t) => {
    const comment = await t.get<PhotoCommentRecord>('photoComments', id);
    if (!comment) {
      return { notFound: true as const, forbidden: false as const, photoPostId: '', commentCount: 0 };
    }
    if (comment.userID !== caller.id) {
      return { notFound: false as const, forbidden: true as const, photoPostId: comment.photoPostId, commentCount: 0 };
    }

    const post = await t.get<PhotoPostRecord>('photoPosts', comment.photoPostId);
    const commentCount = Math.max(0, (post?.commentCount ?? 0) - 1);
    await t.del('photoComments', id);
    if (post) {
      await t.put('photoPosts', { ...post, commentCount });
    }
    return { notFound: false as const, forbidden: false as const, photoPostId: comment.photoPostId, commentCount };
  });

  if (result.notFound) {
    return json(404, { error: 'Comment not found.' });
  }
  if (result.forbidden) {
    return json(403, { error: 'You can only delete your own comments.' });
  }

  return json(200, { id, photoPostId: result.photoPostId, commentCount: result.commentCount });
}

export async function photoComments(req: DemoRequest): Promise<Response> {
  if (req.method === 'GET') return handleGet(req);
  if (req.method === 'POST') return handlePost(req);
  if (req.method === 'DELETE') return handleDelete(req);
  return methodNotAllowed();
}
