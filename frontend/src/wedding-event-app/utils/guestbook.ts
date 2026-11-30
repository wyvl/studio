import { UserSummary } from "./users";

export const GUESTBOOK_URL = import.meta.env.VITE_GUESTBOOK_URL || 'http://localhost:8080';

export interface GuestbookMessage {
  id: string;
  text: string;
  from: string;
  fromUsers: UserSummary[];
  mediaItemId: string | null;
  baseUrl: string | null;
  mediaType: string | null;
  downloadUrl?: string | null;
  createdAt: string | null;
}

export const fetchGuestbookMessages = async (
  callerUserID: string,
  opts?: { includeDownloadUrls?: boolean; limit?: number; pageToken?: string | null }
): Promise<{ messages: GuestbookMessage[]; nextPageToken: string | null }> => {
  const params = new URLSearchParams({ callerUserID });
  if (opts?.includeDownloadUrls) params.set('includeDownloadUrls', 'true');
  if (opts?.limit) params.set('limit', String(opts.limit));
  if (opts?.pageToken) params.set('pageToken', opts.pageToken);
  const res = await fetch(`${GUESTBOOK_URL}?${params.toString()}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to load guestbook messages');
  }
  const data = await res.json();
  return { messages: data.messages ?? [], nextPageToken: data.nextPageToken ?? null };
};

// Pages through every guestbook message (limit=100 per request) until nextPageToken
// is null. Only used by "Download all photos", which needs the full set rather than
// the pages currently loaded on screen.
export const fetchAllGuestbookMessages = async (
  callerUserID: string,
  opts?: { includeDownloadUrls?: boolean }
): Promise<GuestbookMessage[]> => {
  const all: GuestbookMessage[] = [];
  let pageToken: string | null = null;
  do {
    const res = await fetchGuestbookMessages(callerUserID, {
      includeDownloadUrls: opts?.includeDownloadUrls,
      limit: 100,
      pageToken,
    });
    all.push(...res.messages);
    pageToken = res.nextPageToken;
  } while (pageToken);
  return all;
};

export const postGuestbookMessage = async (params: {
  callerUserID: string;
  text: string;
  fromUserIDs: string[];
  uploadToken: string;
}): Promise<GuestbookMessage> => {
  const res = await fetch(GUESTBOOK_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params)
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to post message');
  }

  return res.json();
};

export const deleteGuestbookMessage = async (params: {
  id: string;
  callerUserID: string;
}): Promise<void> => {
  const res = await fetch(GUESTBOOK_URL, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params)
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to delete message');
  }
};

export const updateGuestbookMessage = async (params: {
  id: string;
  callerUserID: string;
  text: string;
  fromUserIDs: string[];
  uploadToken?: string;
}): Promise<GuestbookMessage> => {
  const res = await fetch(GUESTBOOK_URL, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params)
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to update message');
  }

  return res.json();
};
