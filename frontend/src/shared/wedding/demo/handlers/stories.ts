// Ported from the former Cloud Functions backend (stories.ts).
import { get, getAll, PhotoPostRecord, StoryRecord, tx } from '../db';
import { bodyObject, compareIds, DemoRequest, json, methodNotAllowed } from '../http';
import { isoMillis, newId, nowIso } from '../ids';
import { demoObjectUrl } from '../mediaUrls';
import { getMedia } from './shared/mediaStore';
import { assertUserHasPermission } from './shared/socialUsers';

// Copied from the former backend's storyPersons.ts.
const VALID_STORY_PERSONS = ['demo', 'demo1', 'ceremony', 'vow', 'iceCream', 'reception'];

async function resolveMediaItem(mediaItemId: string): Promise<{ baseUrl: string | null; mimeType: string | null }> {
  const media = await getMedia(mediaItemId);
  if (!media) return { baseUrl: null, mimeType: null };
  return { baseUrl: await demoObjectUrl(mediaItemId), mimeType: media.mimeType };
}

async function handleGet(): Promise<Response> {
  const docs = (await getAll<StoryRecord>('stories')).sort(
    (a, b) => isoMillis(a.createdAt) - isoMillis(b.createdAt) || compareIds(a.id, b.id)
  );

  const mediaById = new Map<string, { baseUrl: string | null; mimeType: string | null }>();
  for (const id of new Set(docs.map((d) => d.mediaItemId).filter(Boolean))) {
    mediaById.set(id, await resolveMediaItem(id));
  }

  const stories = docs.map((d) => ({
    id: d.id,
    person: d.person,
    photoPostId: d.photoPostId ?? null,
    baseUrl: mediaById.get(d.mediaItemId)?.baseUrl ?? null,
    mimeType: mediaById.get(d.mediaItemId)?.mimeType ?? null,
    createdAt: d.createdAt,
  }));

  return json(200, { stories });
}

async function handlePost(req: DemoRequest): Promise<Response> {
  const { person, photoPostId, callerUserID } = bodyObject(req);

  if (typeof photoPostId !== 'string' || photoPostId.trim().length === 0) {
    return json(400, { error: 'photoPostId is required.' });
  }

  if (typeof person !== 'string' || !VALID_STORY_PERSONS.includes(person)) {
    return json(400, { error: `person must be one of: ${VALID_STORY_PERSONS.join(', ')}.` });
  }

  const caller = await assertUserHasPermission(callerUserID, 'canAddStories');
  if (caller instanceof Response) {
    return caller;
  }

  const post = await get<PhotoPostRecord>('photoPosts', photoPostId);
  if (!post) {
    return json(404, { error: 'Photo post not found.' });
  }

  // Idempotent per photoPostId + person.
  const story = await tx(['stories'], 'readwrite', async (t) => {
    const existing = (await t.getAll<StoryRecord>('stories')).find(
      (s) => s.photoPostId === photoPostId && s.person === person
    );
    if (existing) {
      return existing;
    }
    const created: StoryRecord = {
      id: newId(),
      person,
      mediaItemId: post.mediaItemId,
      photoPostId,
      createdAt: nowIso(),
    };
    await t.put('stories', created);
    return created;
  });

  const media = await resolveMediaItem(post.mediaItemId);
  return json(200, {
    id: story.id,
    person,
    photoPostId,
    baseUrl: media.baseUrl,
    mimeType: media.mimeType,
    createdAt: story.createdAt ?? nowIso(),
  });
}

async function handleDelete(req: DemoRequest): Promise<Response> {
  const { id, callerUserID } = bodyObject(req);

  if (typeof id !== 'string' || id.trim().length === 0) {
    return json(400, { error: 'Story id is required.' });
  }

  const caller = await assertUserHasPermission(callerUserID, 'canAddStories');
  if (caller instanceof Response) {
    return caller;
  }

  const story = await get<StoryRecord>('stories', id);
  if (!story) {
    return json(404, { error: 'Story not found.' });
  }
  if (!story.photoPostId) {
    return json(400, { error: 'This story is not attached to a photo post.' });
  }

  await tx(['stories'], 'readwrite', (t) => t.del('stories', id));
  return json(200, { id });
}

export async function stories(req: DemoRequest): Promise<Response> {
  if (req.method === 'GET') return handleGet();
  if (req.method === 'POST') return handlePost(req);
  if (req.method === 'DELETE') return handleDelete(req);
  return methodNotAllowed();
}
