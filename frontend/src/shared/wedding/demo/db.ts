// Tiny promise wrapper over the demo IndexedDB database. Each store mirrors a Firestore
// collection the backend uses (keyed the same way), plus `media`/`uploads` standing in
// for Google Photos bytes. The data set is tiny, so handlers getAll() and filter in memory.

const DB_NAME = 'ev-demo';
const DB_VERSION = 1;

const STORE_KEYS = {
  meta: 'key',
  users: 'id',
  hashTags: 'id',
  photoPosts: 'id',
  photoLikes: 'id',
  photoComments: 'id',
  guestbookMessages: 'id',
  stories: 'id',
  prizes: 'id',
  prizeVoteTallies: 'id',
  photoVotes: 'id',
  notifications: 'id',
  infoReads: 'userID',
  rsvps: 'invite',
  media: 'mediaItemId',
  uploads: 'uploadToken',
} as const;

export type StoreName = keyof typeof STORE_KEYS;
export const ALL_STORES = Object.keys(STORE_KEYS) as StoreName[];

// ---- Record shapes (ISO strings stand in for Firestore Timestamps) ----

export interface MetaRecord {
  key: 'bootstrap';
  seedVersion: number;
  bootstrappedAt: string;
}

export interface UserRecord {
  id: string;
  name: string;
  avatarUrl: string | null;
  relatedUserIDs: string[];
  permissions: string[];
}

export interface HashTagRecord {
  id: string;
  name: string;
  order: number | null;
}

export interface PhotoPostRecord {
  id: string;
  mediaItemId: string;
  uploadedByUserID: string;
  uploadedByName: string;
  mentionedUserIDs: string[];
  hashTags: string[];
  likeCount: number;
  commentCount: number;
  uploadedAt: string | null;
  mediaCreationTime: string | null;
}

export interface PhotoLikeRecord {
  id: string;
  photoPostId: string;
  userID: string;
  createdAt: string;
}

export interface PhotoCommentRecord {
  id: string;
  photoPostId: string;
  userID: string;
  authorName: string;
  text: string;
  createdAt: string | null;
}

export interface GuestbookMessageRecord {
  id: string;
  text: string;
  fromUserIDs: string[];
  from: string;
  mediaItemId: string;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface StoryRecord {
  id: string;
  person: string;
  mediaItemId: string;
  photoPostId: string | null;
  createdAt: string | null;
}

export interface PrizeRecord {
  id: string;
  name: string;
  header: string | null;
  description: string | null;
  order: number;
  winnerPostId: string | null;
  announcedAt: string | null;
  announcedByUserID: string | null;
}

export interface PrizeVoteTallyRecord {
  id: string;
  prizeId: string;
  photoPostId: string;
  voteCount: number;
  firstVotedAt: string | null;
  lastVotedAt: string | null;
}

export interface PhotoVoteRecord {
  id: string;
  prizeId: string;
  photoPostId: string;
  userID: string;
  createdAt: string;
}

export type NotificationType = 'like' | 'comment' | 'mention' | 'vote' | 'prizeWin';

export interface NotificationRecord {
  id: string;
  recipientUserID: string;
  type: NotificationType;
  photoPostId: string;
  postMediaItemId: string | null;
  actorUserID: string;
  actorName: string;
  actorAvatarUrl: string | null;
  commentText: string | null;
  prizeId: string | null;
  prizeName: string | null;
  read: boolean;
  createdAt: string | null;
}

export interface InfoReadsRecord {
  userID: string;
  readAt: Record<string, string>;
  updatedAt: string;
}

export interface RsvpRecord {
  invite: string;
  data: unknown;
  updatedAt: string;
}

export interface MediaRecord {
  mediaItemId: string;
  blob: Blob;
  mimeType: string;
  posterBlob: Blob | null;
  creationTime: string;
  album: 'wedding' | 'guestbook';
  description: string;
}

export interface UploadRecord {
  uploadToken: string;
  blob: Blob;
  mimeType: string;
  posterBlob: Blob | null;
  creationTime: string;
  createdAt: string;
}

// ---- Connection ----

let dbPromise: Promise<IDBDatabase> | null = null;

export function openDemoDb(): Promise<IDBDatabase> {
  if (!dbPromise) {
    const opening = new Promise<IDBDatabase>((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB is not available.'));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        for (const [name, keyPath] of Object.entries(STORE_KEYS)) {
          if (!db.objectStoreNames.contains(name)) {
            db.createObjectStore(name, { keyPath });
          }
        }
      };
      req.onsuccess = () => {
        const db = req.result;
        // Another tab deleting the database (reset) must not be blocked by this one.
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        resolve(db);
      };
      req.onerror = () => reject(req.error ?? new Error('Failed to open the demo database.'));
    });
    dbPromise = opening;
    opening.catch(() => {
      if (dbPromise === opening) dbPromise = null;
    });
  }
  return dbPromise;
}

function promisify<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export interface Tx {
  get<T>(store: StoreName, key: IDBValidKey): Promise<T | undefined>;
  getAll<T>(store: StoreName): Promise<T[]>;
  put(store: StoreName, value: unknown): Promise<void>;
  del(store: StoreName, key: IDBValidKey): Promise<void>;
  clear(store: StoreName): Promise<void>;
}

// Runs `fn` inside one IndexedDB transaction (the Firestore runTransaction / batch
// equivalent). `fn` must only await requests made through `t` - awaiting anything else
// (timers, fetch) lets the transaction auto-commit. Throwing aborts it.
export async function tx<T>(stores: StoreName[], mode: IDBTransactionMode, fn: (t: Tx) => Promise<T>): Promise<T> {
  const db = await openDemoDb();
  const transaction = db.transaction(stores, mode);
  const done = new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error ?? new DOMException('Transaction aborted.', 'AbortError'));
  });

  const t: Tx = {
    get: <V>(store: StoreName, key: IDBValidKey) =>
      promisify(transaction.objectStore(store).get(key)) as Promise<V | undefined>,
    getAll: <V>(store: StoreName) => promisify(transaction.objectStore(store).getAll()) as Promise<V[]>,
    put: async (store, value) => {
      await promisify(transaction.objectStore(store).put(value));
    },
    del: async (store, key) => {
      await promisify(transaction.objectStore(store).delete(key));
    },
    clear: async (store) => {
      await promisify(transaction.objectStore(store).clear());
    },
  };

  let result: T;
  try {
    result = await fn(t);
  } catch (err) {
    done.catch(() => undefined);
    try {
      transaction.abort();
    } catch {
      // already finished
    }
    throw err;
  }
  await done;
  return result;
}

export function get<T>(store: StoreName, key: IDBValidKey): Promise<T | undefined> {
  return tx([store], 'readonly', (t) => t.get<T>(store, key));
}

export function getAll<T>(store: StoreName): Promise<T[]> {
  return tx([store], 'readonly', (t) => t.getAll<T>(store));
}

export function put(store: StoreName, value: unknown): Promise<void> {
  return tx([store], 'readwrite', (t) => t.put(store, value));
}

export function del(store: StoreName, key: IDBValidKey): Promise<void> {
  return tx([store], 'readwrite', (t) => t.del(store, key));
}

export async function deleteDemoDb(): Promise<void> {
  if (dbPromise) {
    try {
      (await dbPromise).close();
    } catch {
      // never opened
    }
    dbPromise = null;
  }
  if (typeof indexedDB === 'undefined') return;
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.deleteDatabase(DB_NAME);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    // Other tabs close on versionchange; don't hang forever if one doesn't.
    req.onblocked = () => setTimeout(resolve, 3000);
  });
}
