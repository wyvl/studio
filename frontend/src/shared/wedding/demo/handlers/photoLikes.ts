// Ported from the former Cloud Functions backend (photoLikes.ts).
import { PhotoLikeRecord, PhotoPostRecord, tx } from '../db';
import { bodyObject, DemoRequest, json, methodNotAllowed } from '../http';
import { nowIso } from '../ids';
import { pushNotification } from './shared/pushNotification';
import { assertUserExists } from './shared/socialUsers';

export async function photoLikes(req: DemoRequest): Promise<Response> {
  if (req.method !== 'POST') {
    return methodNotAllowed();
  }

  const { photoPostId, userID } = bodyObject(req);

  if (typeof photoPostId !== 'string' || photoPostId.trim().length === 0) {
    return json(400, { error: 'photoPostId is required.' });
  }

  const user = await assertUserExists(userID);
  if (user instanceof Response) {
    return user;
  }

  const likeId = `${photoPostId}_${user.id}`;

  // Toggle + likeCount ±1 in one transaction, so a double-tap race serializes.
  const result = await tx(['photoPosts', 'photoLikes'], 'readwrite', async (t) => {
    const post = await t.get<PhotoPostRecord>('photoPosts', photoPostId);
    if (!post) {
      return { notFound: true as const, liked: false, likeCount: 0 };
    }
    const alreadyLiked = Boolean(await t.get<PhotoLikeRecord>('photoLikes', likeId));
    const currentLikeCount = post.likeCount ?? 0;
    const likeCount = alreadyLiked ? currentLikeCount - 1 : currentLikeCount + 1;

    if (alreadyLiked) {
      await t.del('photoLikes', likeId);
    } else {
      await t.put('photoLikes', { id: likeId, photoPostId, userID: user.id, createdAt: nowIso() } satisfies PhotoLikeRecord);
    }
    await t.put('photoPosts', { ...post, likeCount });

    return { notFound: false as const, liked: !alreadyLiked, likeCount };
  });

  if (result.notFound) {
    return json(404, { error: 'Photo post not found.' });
  }

  if (result.liked) {
    await pushNotification({ kind: 'like', photoPostId, actor: user });
  }

  return json(200, { photoPostId, likeCount: result.likeCount, liked: result.liked });
}
