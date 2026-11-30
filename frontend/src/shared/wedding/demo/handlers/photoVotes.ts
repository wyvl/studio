// Ported from the former Cloud Functions backend (photoVotes.ts).
import {
  get,
  getAll,
  PhotoLikeRecord,
  PhotoPostRecord,
  PhotoVoteRecord,
  PrizeRecord,
  PrizeVoteTallyRecord,
  tx,
} from '../db';
import { bodyObject, compareIds, DemoRequest, json, methodNotAllowed, queryParam } from '../http';
import { isoMillis, nowIso } from '../ids';
import { serializePost } from './photoPosts';
import { pushNotification } from './shared/pushNotification';
import { assertUserExists, assertUserHasPermission, getUserIfExists, ResolvedUser } from './shared/socialUsers';

// Tallies with a positive count, voteCount desc (Firestore: where voteCount > 0, orderBy desc).
function activeTallies(all: PrizeVoteTallyRecord[], prizeId: string): PrizeVoteTallyRecord[] {
  return all
    .filter((t) => t.prizeId === prizeId && t.voteCount > 0)
    .sort((a, b) => b.voteCount - a.voteCount || compareIds(b.id, a.id));
}

type SerializedPost = ReturnType<typeof serializePost>;

async function handleGet(req: DemoRequest): Promise<Response> {
  const callerUserID = queryParam(req, 'callerUserID');
  let caller: ResolvedUser | null = null;
  if (typeof callerUserID === 'string' && callerUserID.trim().length > 0) {
    caller = await getUserIfExists(callerUserID);
    if (!caller) {
      return json(404, { error: 'User not found.' });
    }
  }

  const [prizeDocs, allTallies, allVotes, allPosts, allLikes] = await Promise.all([
    getAll<PrizeRecord>('prizes'),
    getAll<PrizeVoteTallyRecord>('prizeVoteTallies'),
    getAll<PhotoVoteRecord>('photoVotes'),
    getAll<PhotoPostRecord>('photoPosts'),
    getAll<PhotoLikeRecord>('photoLikes'),
  ]);

  prizeDocs.sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || compareIds(a.id, b.id));

  const postById = new Map(allPosts.map((p) => [p.id, p]));
  const likeIds = new Set(allLikes.map((l) => l.id));

  const avatarByUploaderId = new Map<string, string | null>();
  for (const uid of new Set(allPosts.map((p) => p.uploadedByUserID).filter(Boolean))) {
    avatarByUploaderId.set(uid, (await getUserIfExists(uid))?.avatarUrl ?? null);
  }

  const serialize = (post: PhotoPostRecord): SerializedPost =>
    serializePost(
      post,
      avatarByUploaderId.get(post.uploadedByUserID) ?? null,
      caller ? likeIds.has(`${post.id}_${caller.id}`) : false
    );

  const prizes = prizeDocs.map((prize) => {
    const tallies = activeTallies(allTallies, prize.id);
    const callerVotedPhotoPostIds = caller
      ? allVotes.filter((v) => v.prizeId === prize.id && v.userID === caller!.id).map((v) => v.photoPostId)
      : [];

    const winnerPostId = prize.winnerPostId ?? null;
    const talliesByPostId = new Map(tallies.map((t) => [t.photoPostId, t]));

    const nominees: {
      voteCount: number;
      isWinner: boolean;
      post: SerializedPost | null;
      _likeCount: number;
      _lastVotedAt: number;
      _postId: string;
    }[] = [];

    for (const t of tallies) {
      const post = postById.get(t.photoPostId);
      if (!post) {
        // Deleted non-winner nominees are dropped; a deleted winner is surfaced below.
        continue;
      }
      nominees.push({
        voteCount: t.voteCount,
        isWinner: winnerPostId === t.photoPostId,
        post: serialize(post),
        _likeCount: post.likeCount ?? 0,
        _lastVotedAt: isoMillis(t.lastVotedAt),
        _postId: post.id,
      });
    }

    // Ranking: voteCount desc, likeCount desc, lastVotedAt desc, id asc.
    nominees.sort((a, b) => {
      if (a.voteCount !== b.voteCount) return b.voteCount - a.voteCount;
      if (a._likeCount !== b._likeCount) return b._likeCount - a._likeCount;
      if (a._lastVotedAt !== b._lastVotedAt) return b._lastVotedAt - a._lastVotedAt;
      return compareIds(a._postId, b._postId);
    });

    let ordered = nominees;
    if (winnerPostId) {
      const winnerIdx = nominees.findIndex((n) => n._postId === winnerPostId);
      if (winnerIdx >= 0) {
        const [winner] = nominees.splice(winnerIdx, 1);
        ordered = [winner, ...nominees];
      } else {
        // Winner has no surviving nominee entry — synthesize one, pinned first.
        const winnerPost = postById.get(winnerPostId);
        ordered = [
          {
            voteCount: talliesByPostId.get(winnerPostId)?.voteCount ?? 0,
            isWinner: true,
            post: winnerPost ? serialize(winnerPost) : null,
            _likeCount: 0,
            _lastVotedAt: 0,
            _postId: winnerPostId,
          },
          ...nominees,
        ];
      }
    }

    return {
      id: prize.id,
      name: prize.name,
      header: prize.header ?? null,
      description: prize.description ?? null,
      order: prize.order ?? 0,
      callerVotedPhotoPostIds,
      announced: winnerPostId != null,
      winnerPostId,
      announcedAt: prize.announcedAt ?? null,
      nominees: ordered.map((n) => ({ voteCount: n.voteCount, isWinner: n.isWinner, post: n.post })),
    };
  });

  return json(200, { prizes });
}

async function handlePost(req: DemoRequest): Promise<Response> {
  const { callerUserID, prizeId, photoPostId } = bodyObject(req);

  const caller = await assertUserExists(callerUserID);
  if (caller instanceof Response) {
    return caller;
  }

  if (typeof prizeId !== 'string' || prizeId.trim().length === 0) {
    return json(400, { error: 'prizeId is required.' });
  }
  if (typeof photoPostId !== 'string' || photoPostId.trim().length === 0) {
    return json(400, { error: 'photoPostId is required.' });
  }

  const voteId = `${prizeId}_${photoPostId}_${caller.id}`;
  const tallyId = `${prizeId}_${photoPostId}`;

  const result = await tx(['prizes', 'photoPosts', 'photoVotes', 'prizeVoteTallies'], 'readwrite', async (t) => {
    const prize = await t.get<PrizeRecord>('prizes', prizeId);
    const post = await t.get<PhotoPostRecord>('photoPosts', photoPostId);
    const vote = await t.get<PhotoVoteRecord>('photoVotes', voteId);
    const tally = await t.get<PrizeVoteTallyRecord>('prizeVoteTallies', tallyId);

    if (!prize) {
      return { status: 404 as const, error: 'Prize not found.' };
    }
    if (prize.winnerPostId != null) {
      return { status: 409 as const, error: 'Voting for this prize is closed.' };
    }
    if (!post) {
      return { status: 404 as const, error: 'Photo post not found.' };
    }

    const now = nowIso();
    const currentCount = tally?.voteCount ?? 0;
    const baseTally: PrizeVoteTallyRecord = tally ?? {
      id: tallyId,
      prizeId,
      photoPostId,
      voteCount: 0,
      firstVotedAt: null,
      lastVotedAt: null,
    };

    if (vote) {
      await t.del('photoVotes', voteId);
      await t.put('prizeVoteTallies', { ...baseTally, voteCount: currentCount - 1 });
      return { status: 200 as const, voted: false, voteCount: Math.max(0, currentCount - 1), prizeName: prize.name };
    }

    await t.put('photoVotes', { id: voteId, prizeId, photoPostId, userID: caller.id, createdAt: now } satisfies PhotoVoteRecord);
    await t.put('prizeVoteTallies', {
      ...baseTally,
      voteCount: currentCount + 1,
      lastVotedAt: now,
      firstVotedAt: tally ? baseTally.firstVotedAt : now,
    });
    return { status: 200 as const, voted: true, voteCount: currentCount + 1, prizeName: prize.name };
  });

  if (result.status !== 200) {
    return json(result.status, { error: result.error });
  }

  if (result.voted) {
    await pushNotification({ kind: 'vote', photoPostId, prizeId, prizeName: result.prizeName, actor: caller });
  }

  return json(200, { prizeId, photoPostId, voted: result.voted, voteCount: result.voteCount });
}

async function handlePut(req: DemoRequest): Promise<Response> {
  const { callerUserID, prizeId, photoPostId } = bodyObject(req);

  if (typeof prizeId !== 'string' || prizeId.trim().length === 0) {
    return json(400, { error: 'prizeId is required.' });
  }
  if (typeof photoPostId !== 'string' || photoPostId.trim().length === 0) {
    return json(400, { error: 'photoPostId is required.' });
  }

  const caller = await assertUserHasPermission(callerUserID, 'canAnnouncePrize');
  if (caller instanceof Response) {
    return caller;
  }

  const [prize, post] = await Promise.all([
    get<PrizeRecord>('prizes', prizeId),
    get<PhotoPostRecord>('photoPosts', photoPostId),
  ]);

  if (!prize) {
    return json(404, { error: 'Prize not found.' });
  }
  if (!post) {
    return json(404, { error: 'Photo post not found.' });
  }
  if (prize.winnerPostId != null) {
    return json(409, { error: 'This prize has already been announced.' });
  }

  const tallies = activeTallies(await getAll<PrizeVoteTallyRecord>('prizeVoteTallies'), prizeId);
  if (tallies.length === 0) {
    return json(422, { error: 'This prize has no votes yet.' });
  }

  const distinctCounts: number[] = [];
  for (const t of tallies) {
    if (distinctCounts[distinctCounts.length - 1] !== t.voteCount) {
      distinctCounts.push(t.voteCount);
    }
  }
  const threshold = distinctCounts.length >= 10 ? distinctCounts[9] : distinctCounts[distinctCounts.length - 1];

  const targetTally = tallies.find((t) => t.photoPostId === photoPostId);
  if (!targetTally || targetTally.voteCount < threshold) {
    return json(422, { error: 'That photo is not in this prize’s winner-eligible set.' });
  }

  const announcedAt = nowIso();
  await tx(['prizes'], 'readwrite', async (t) => {
    const current = (await t.get<PrizeRecord>('prizes', prizeId)) ?? prize;
    await t.put('prizes', { ...current, winnerPostId: photoPostId, announcedByUserID: caller.id, announcedAt });
  });

  await pushNotification({ kind: 'prizeWin', photoPostId, prizeId, prizeName: prize.name, actor: caller });

  return json(200, {
    prizeId,
    winnerPostId: photoPostId,
    announced: true,
    announcedAt,
    winnerVoteCount: targetTally.voteCount,
  });
}

export async function photoVotes(req: DemoRequest): Promise<Response> {
  if (req.method === 'GET') return handleGet(req);
  if (req.method === 'POST') return handlePost(req);
  if (req.method === 'PUT') return handlePut(req);
  return methodNotAllowed();
}
