import { UserSummary } from "./users";

export const PHOTO_POSTS_URL = import.meta.env.VITE_PHOTO_POSTS_URL || 'http://localhost:8080';

export interface PhotoPost {
  id: string;
  mediaItemId: string;
  uploadedByUser: UserSummary;
  mentionedUserIDs: string[];
  hashTags: string[];
  likeCount: number;
  likedByCallerUserID: boolean;
  commentCount: number;
  uploadedAt: string | null;
  mediaCreationTime: string;
}

export type PhotoPostsSort = 'uploadedAtDesc' | 'mediaCreationTimeAsc';

export interface FetchPhotoPostsParams {
  callerUserID?: string;
  mentionedUserIDs?: string[];
  hashTags?: string[];
  limit?: number;
  pageToken?: string | null;
  sort?: PhotoPostsSort;
}

// Feed/gallery browsing is public - callerUserID is optional, only used to resolve
// likedByCallerUserID for the signed-in user.
export const fetchPhotoPosts = async (
  params: FetchPhotoPostsParams = {}
): Promise<{ photoPosts: PhotoPost[]; nextPageToken: string | null }> => {
  const query = new URLSearchParams();
  if (params.callerUserID) query.set('callerUserID', params.callerUserID);
  if (params.mentionedUserIDs?.length) query.set('mentionedUserIDs', params.mentionedUserIDs.join(','));
  if (params.hashTags?.length) query.set('hashTags', params.hashTags.join(','));
  if (params.limit) query.set('limit', String(params.limit));
  if (params.pageToken) query.set('pageToken', params.pageToken);
  if (params.sort) query.set('sort', params.sort);

  const res = await fetch(`${PHOTO_POSTS_URL}?${query.toString()}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to load photo posts');
  }
  return res.json();
};

// Single-post fetch used to pin a notification's post above the feed. A 404 (the post
// was deleted since the notification was created) is a normal "nothing to pin" - mapped
// to null rather than thrown.
export const fetchPhotoPostById = async (
  id: string,
  callerUserID?: string
): Promise<PhotoPost | null> => {
  const query = new URLSearchParams();
  if (callerUserID) query.set('callerUserID', callerUserID);
  const qs = query.toString();
  const res = await fetch(`${PHOTO_POSTS_URL}/${encodeURIComponent(id)}${qs ? `?${qs}` : ''}`);
  if (res.status === 404) return null;
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to load photo post');
  }
  return res.json();
};

export interface PhotoPostInput {
  uploadToken: string;
  mentionedUserIDs?: string[];
  hashTags?: string[];
}

// Creates one or more photo posts in a single request. The backend resolves every
// uploadToken through one Google Photos mediaItems:batchCreate call (with backoff on
// the shared "concurrent write" quota), so several photos cost one API write, not N.
// Returned array is aligned 1:1 with `posts` (a failed entry is null); `failedCount`
// is how many could not be saved (e.g. still throttled after retries) - the rest
// still succeeded.
export const postPhotoPosts = async (params: {
  callerUserID: string;
  uploadedByUserID: string;
  posts: PhotoPostInput[];
}): Promise<{ photoPosts: (PhotoPost | null)[]; failedCount: number }> => {
  const res = await fetch(PHOTO_POSTS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params)
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to post photo');
  }
  const data = await res.json();
  return { photoPosts: data.photoPosts ?? [], failedCount: data.failedCount ?? 0 };
};

export const updatePhotoPost = async (params: {
  id: string;
  callerUserID: string;
  mentionedUserIDs: string[];
  hashTags: string[];
}): Promise<PhotoPost> => {
  const res = await fetch(PHOTO_POSTS_URL, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params)
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to update post');
  }
  return res.json();
};

export const deletePhotoPost = async (params: {
  id: string;
  callerUserID: string;
}): Promise<void> => {
  const res = await fetch(PHOTO_POSTS_URL, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params)
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to delete post');
  }
};
