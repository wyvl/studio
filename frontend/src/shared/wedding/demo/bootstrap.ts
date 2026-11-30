// First-run detection, seeding, and reset for the demo's IndexedDB data.
import { GUESTBOOK_PHOTO_ASPECT } from '../../../wedding-event-app/utils/cropImage';
import { clearMediaCache } from '../../../wedding-event-app/utils/mediaCache';
import { DEMO_SEED_VERSION_KEY, SEED_VERSION } from './config';
import {
  ALL_STORES,
  deleteDemoDb,
  get,
  GuestbookMessageRecord,
  MetaRecord,
  NotificationRecord,
  PhotoCommentRecord,
  PhotoLikeRecord,
  PhotoPostRecord,
  PhotoVoteRecord,
  PrizeRecord,
  PrizeVoteTallyRecord,
  put,
  StoreName,
  StoryRecord,
  tx,
  UserRecord,
} from './db';
import { getRealFetch } from './fetchInterceptor';
import { buildFromDisplayName } from './handlers/shared/guestNames';
import { createMediaItemFromUpload, ingestUpload } from './handlers/shared/mediaStore';
import { revokeAllDemoObjectUrls } from './mediaUrls';
import {
  seedGuestbookMessages,
  seedHashTags,
  seedNotifications,
  seedPhotoComments,
  seedPhotoLikes,
  seedPhotoPosts,
  seedPhotoVotes,
  seedPrizes,
  seedPrizeVoteTallies,
  seedStories,
  seedUsers,
} from './seed/fixtures';

export interface BootstrapProgress {
  done: number;
  total: number;
  label: string;
}

// Identity keys removed on first run (the app starts signed out) and on reset.
const IDENTITY_KEYS = ['inviteCode', 'socialUserId', 'socialUser'];
const RESET_KEYS = [...IDENTITY_KEYS, 'google_photos_access_token', 'google_photos_token_expiry', DEMO_SEED_VERSION_KEY];

const LOCK_NAME = 'ev-demo-bootstrap';

// ---- Readiness: every handler awaits this, so calls made mid-bootstrap wait. ----

let resolveReady: () => void = () => undefined;
export const demoReady: Promise<void> = new Promise((resolve) => {
  resolveReady = resolve;
});

export function markDemoReady(): void {
  resolveReady();
}

function removeLocalStorageKeys(keys: string[]): void {
  try {
    keys.forEach((key) => localStorage.removeItem(key));
  } catch {
    // storage blocked; nothing to clear
  }
}

export async function isDemoFirstRun(): Promise<boolean> {
  const meta = await get<MetaRecord>('meta', 'bootstrap');
  return meta?.seedVersion !== SEED_VERSION;
}

// ---- Seed media ----

function mediaIdFor(asset: string): string {
  return `demo-media-seed-${asset.replace(/\.[^.]+$/, '')}`;
}

function canvasToJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Failed to export demo image.'))), 'image/jpeg', 0.85);
  });
}

// Safety net for a missing asset file: a gradient JPEG with the label on it.
async function fallbackImage(label: string, width: number, height: number): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, '#bae6fd');
  gradient.addColorStop(1, '#fde68a');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = 'rgba(68,64,60,0.85)';
  ctx.font = `bold ${Math.round(width / 10)}px serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, width / 2, height / 2);
  return canvasToJpeg(canvas);
}

async function fetchAsset(asset: string, label: string, width: number, height: number): Promise<Blob> {
  try {
    const res = await getRealFetch()(`/shared/wedding/demo/${asset}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const blob = await res.blob();
    if (!blob.type.startsWith('image/')) throw new Error(`unexpected type ${blob.type}`);
    return blob;
  } catch (err) {
    console.warn(`demo: asset /shared/wedding/demo/${asset} unavailable, generating a placeholder`, err);
    return fallbackImage(label, width, height);
  }
}

// Center-crops to the guestbook print aspect, like the crop flow does for real uploads.
async function cropToGuestbookAspect(blob: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(blob);
  let width = bitmap.width;
  let height = Math.round(width / GUESTBOOK_PHOTO_ASPECT);
  if (height > bitmap.height) {
    height = bitmap.height;
    width = Math.round(height * GUESTBOOK_PHOTO_ASPECT);
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  ctx.drawImage(bitmap, (bitmap.width - width) / 2, (bitmap.height - height) / 2, width, height, 0, 0, width, height);
  bitmap.close();
  return canvasToJpeg(canvas);
}

// Goes through the same ingest -> batchCreate path as a real upload.
async function seedMedia(blob: Blob, asset: string, album: 'wedding' | 'guestbook', creationTime: number): Promise<string> {
  const token = await ingestUpload(blob, 'image/jpeg', creationTime);
  const mediaItemId = mediaIdFor(asset);
  await createMediaItemFromUpload(token, album, `Demo seed ${asset}`, mediaItemId);
  return mediaItemId;
}

// ---- Bootstrap ----

async function seed(onProgress?: (p: BootstrapProgress) => void): Promise<void> {
  const total = seedPhotoPosts.length + seedGuestbookMessages.length + 2;
  let done = 0;
  const report = (label: string) => onProgress?.({ done, total, label });
  const assetCount = seedPhotoPosts.length + seedGuestbookMessages.length;

  const now = Date.now();
  const ago = (minutes: number) => new Date(now - minutes * 60_000).toISOString();
  const iso = (value: string) => new Date(value).toISOString();

  report('Preparing the demo');
  try {
    await navigator.storage?.persist?.();
  } catch {
    // best effort
  }
  removeLocalStorageKeys(IDENTITY_KEYS);

  const mediaIdByPost = new Map<string, string>();
  for (const p of seedPhotoPosts) {
    report(`Downloading demo photos ${done + 1}/${assetCount}`);
    const blob = await fetchAsset(p.asset, `#${p.hashTags[0]}`, 1200, 1600);
    mediaIdByPost.set(p.id, await seedMedia(blob, p.asset, 'wedding', Date.parse(p.mediaCreationTime)));
    done++;
  }

  const mediaIdByMessage = new Map<string, string>();
  for (const m of seedGuestbookMessages) {
    report(`Downloading demo photos ${done + 1}/${assetCount}`);
    const blob = await fetchAsset(m.asset, 'Guestbook', 1200, 1200);
    const cropped = await cropToGuestbookAspect(blob).catch(() => blob);
    mediaIdByMessage.set(m.id, await seedMedia(cropped, m.asset, 'guestbook', now - m.minutesAgo * 60_000));
    done++;
  }

  report('Writing posts and guestbook');
  const userById = new Map(seedUsers.map((u) => [u.id, u]));

  const users: UserRecord[] = seedUsers.map((u) => ({ ...u, permissions: [...u.permissions] }));
  const hashTags = seedHashTags.map((h, order) => ({ id: h.key, name: h.name, order }));
  const prizes: PrizeRecord[] = seedPrizes.map((p, index) => ({
    ...p,
    order: (index + 1) * 10,
    winnerPostId: null,
    announcedAt: null,
    announcedByUserID: null,
  }));
  const photoPosts: PhotoPostRecord[] = seedPhotoPosts.map((p) => ({
    id: p.id,
    mediaItemId: mediaIdByPost.get(p.id)!,
    uploadedByUserID: p.uploadedBy,
    uploadedByName: userById.get(p.uploadedBy)!.name,
    mentionedUserIDs: p.mentions,
    hashTags: p.hashTags,
    likeCount: p.likeCount,
    commentCount: p.commentCount,
    uploadedAt: ago(p.uploadedMinutesAgo),
    mediaCreationTime: iso(p.mediaCreationTime),
  }));
  const photoLikes: PhotoLikeRecord[] = seedPhotoLikes.map((l) => ({
    id: `${l.photoPostId}_${l.userID}`,
    photoPostId: l.photoPostId,
    userID: l.userID,
    createdAt: ago(l.minutesAgo),
  }));
  const photoComments: PhotoCommentRecord[] = seedPhotoComments.map((c) => ({
    id: c.id,
    photoPostId: c.photoPostId,
    userID: c.userID,
    authorName: c.authorName,
    text: c.text,
    createdAt: ago(c.minutesAgo),
  }));
  const guestbookMessages: GuestbookMessageRecord[] = seedGuestbookMessages.map((m) => ({
    id: m.id,
    text: m.text,
    fromUserIDs: m.fromUserIDs,
    from: m.from ?? buildFromDisplayName(m.fromUserIDs.map((id) => userById.get(id)!.name)),
    mediaItemId: mediaIdByMessage.get(m.id)!,
    createdAt: ago(m.minutesAgo),
    updatedAt: null,
  }));
  const stories: StoryRecord[] = seedStories.map((s) => ({
    id: s.id,
    person: s.person,
    mediaItemId: mediaIdByPost.get(s.photoPostId)!,
    photoPostId: s.photoPostId,
    createdAt: ago(s.minutesAgo),
  }));
  const tallies: PrizeVoteTallyRecord[] = seedPrizeVoteTallies.map((t) => ({
    id: `${t.prizeId}_${t.photoPostId}`,
    prizeId: t.prizeId,
    photoPostId: t.photoPostId,
    voteCount: t.voteCount,
    firstVotedAt: ago(t.firstMinutesAgo),
    lastVotedAt: ago(t.lastMinutesAgo),
  }));
  const votes: PhotoVoteRecord[] = seedPhotoVotes.map((v) => ({
    id: `${v.prizeId}_${v.photoPostId}_${v.userID}`,
    prizeId: v.prizeId,
    photoPostId: v.photoPostId,
    userID: v.userID,
    createdAt: ago(v.minutesAgo),
  }));
  const notifications: NotificationRecord[] = seedNotifications.map((n) => {
    const actor = userById.get(n.actor)!;
    return {
      id: n.id,
      recipientUserID: 'demo',
      type: n.type,
      photoPostId: n.photoPostId,
      postMediaItemId: mediaIdByPost.get(n.photoPostId) ?? null,
      actorUserID: actor.id,
      actorName: actor.name,
      actorAvatarUrl: actor.avatarUrl,
      commentText: n.commentText,
      prizeId: n.prizeId,
      prizeName: n.prizeName,
      read: n.read,
      createdAt: ago(n.minutesAgo),
    };
  });

  const writes: [StoreName, unknown[]][] = [
    ['users', users],
    ['hashTags', hashTags],
    ['prizes', prizes],
    ['photoPosts', photoPosts],
    ['photoLikes', photoLikes],
    ['photoComments', photoComments],
    ['guestbookMessages', guestbookMessages],
    ['stories', stories],
    ['prizeVoteTallies', tallies],
    ['photoVotes', votes],
    ['notifications', notifications],
  ];
  await tx(
    writes.map(([store]) => store),
    'readwrite',
    async (t) => {
      for (const [store, records] of writes) {
        for (const record of records) {
          await t.put(store, record);
        }
      }
    }
  );
  done++;

  report('Finishing up');
  // Written last, so an interrupted bootstrap counts as a first run again.
  await put('meta', { key: 'bootstrap', seedVersion: SEED_VERSION, bootstrappedAt: new Date().toISOString() } satisfies MetaRecord);
  try {
    localStorage.setItem(DEMO_SEED_VERSION_KEY, String(SEED_VERSION));
  } catch {
    // hint only
  }
  done++;
  report('Ready');
}

async function wipeAllStores(): Promise<void> {
  await tx(ALL_STORES, 'readwrite', async (t) => {
    for (const store of ALL_STORES) {
      await t.clear(store);
    }
  });
}

async function withBootstrapLock(work: () => Promise<void>): Promise<void> {
  // navigator.locks needs a secure context; over plain-http LAN dev, just run.
  if (typeof navigator !== 'undefined' && navigator.locks?.request) {
    await navigator.locks.request(LOCK_NAME, work);
  } else {
    await work();
  }
}

// Seeds the demo under a cross-tab lock. With `wipe`, a stale or half-finished database
// is cleared first; without it (developer re-seed), seeded ids are simply overwritten.
// Never signs anyone in.
export function bootstrapDemo(
  onProgress?: (p: BootstrapProgress) => void,
  opts: { wipe?: boolean } = {}
): Promise<void> {
  return withBootstrapLock(async () => {
    // Another tab may have finished seeding while this one waited for the lock.
    if (opts.wipe && !(await isDemoFirstRun())) return;
    if (opts.wipe) await wipeAllStores();
    await seed(onProgress);
  });
}

// Deletes all local demo data. The caller reloads the page afterwards.
export async function resetDemo(): Promise<void> {
  revokeAllDemoObjectUrls();
  await deleteDemoDb();
  removeLocalStorageKeys(RESET_KEYS);
  try {
    await clearMediaCache();
  } catch {
    // Cache Storage unavailable
  }
}

declare global {
  interface Window {
    __demo?: {
      reset: () => Promise<void>;
      bootstrap: () => Promise<void>;
      isFirstRun: () => Promise<boolean>;
    };
  }
}

export function registerDemoConsole(): void {
  window.__demo = {
    reset: async () => {
      await resetDemo();
      window.location.reload();
    },
    bootstrap: () => bootstrapDemo((p) => console.info(`demo bootstrap: ${p.label} (${p.done}/${p.total})`)),
    isFirstRun: isDemoFirstRun,
  };
}
