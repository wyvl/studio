export const NOTIFICATIONS_URL = import.meta.env.VITE_NOTIFICATIONS_URL || 'http://localhost:8080';

export interface AppNotification {
  id: string;
  type: 'like' | 'comment' | 'mention' | 'vote' | 'prizeWin';
  photoPostId: string;
  postMediaItemId: string;
  actor: { id: string; name: string; avatarUrl: string | null };
  commentText: string | null;
  prizeId: string | null;
  prizeName: string | null;
  read: boolean;
  createdAt: string;
}

export const fetchNotifications = async (params: {
  callerUserID: string;
  limit?: number;
  pageToken?: string | null;
  after?: string;
}): Promise<{ notifications: AppNotification[]; nextPageToken: string | null; unreadCount: number }> => {
  const query = new URLSearchParams({ callerUserID: params.callerUserID });
  if (params.limit) query.set('limit', String(params.limit));
  if (params.pageToken) query.set('pageToken', params.pageToken);
  if (params.after) query.set('after', params.after);

  const res = await fetch(`${NOTIFICATIONS_URL}?${query.toString()}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to load notifications');
  }
  return res.json();
};

export const markNotificationsRead = async (params: {
  callerUserID: string;
  ids?: string[];
  all?: boolean;
}): Promise<{ updated: number; unreadCount: number }> => {
  const res = await fetch(NOTIFICATIONS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params)
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to mark notifications read');
  }
  return res.json();
};
