import { UserSummary } from "./users";

export const PHOTO_COMMENTS_URL = import.meta.env.VITE_PHOTO_COMMENTS_URL || 'http://localhost:8080';

export interface Comment {
  id: string;
  author: UserSummary;
  text: string;
  createdAt: string | null;
}

export const fetchComments = async (params: {
  photoPostId: string;
  limit?: number;
  pageToken?: string | null;
}): Promise<{ comments: Comment[]; nextPageToken: string | null }> => {
  const query = new URLSearchParams({ photoPostId: params.photoPostId });
  if (params.limit) query.set('limit', String(params.limit));
  if (params.pageToken) query.set('pageToken', params.pageToken);

  const res = await fetch(`${PHOTO_COMMENTS_URL}?${query.toString()}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to load comments');
  }
  return res.json();
};

export const postComment = async (params: {
  callerUserID: string;
  photoPostId: string;
  text: string;
}): Promise<Comment & { commentCount: number }> => {
  const res = await fetch(PHOTO_COMMENTS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params)
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to post comment');
  }
  return res.json();
};

export const deleteComment = async (params: {
  id: string;
  callerUserID: string;
}): Promise<{ id: string; photoPostId: string; commentCount: number }> => {
  const res = await fetch(PHOTO_COMMENTS_URL, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params)
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to delete comment');
  }
  return res.json();
};
