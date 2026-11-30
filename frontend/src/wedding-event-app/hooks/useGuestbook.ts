import { useCallback, useEffect, useRef, useState } from "react";
import { fetchGuestbookMessages, GuestbookMessage } from "../utils/guestbook";

const GUESTBOOK_PAGE_SIZE = 5;

function dedupeById(messages: GuestbookMessage[]): GuestbookMessage[] {
  const seen = new Set<string>();
  const out: GuestbookMessage[] = [];
  for (const m of messages) {
    if (seen.has(m.id)) continue;
    seen.add(m.id);
    out.push(m);
  }
  return out;
}

export default function useGuestbook(
  callerUserID: string | null,
  refreshTrigger?: number,
  includeDownloadUrls?: boolean
) {
  const [messages, setMessages] = useState<GuestbookMessage[]>([]);
  const [loading, setLoading] = useState(Boolean(callerUserID));
  const [error, setError] = useState<string | null>(null);
  const [nextPageToken, setNextPageToken] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState(false);
  const [resetNonce, setResetNonce] = useState(0);

  const hasLoadedOnce = useRef(false);

  const fetchFirstPage = useCallback(async () => {
    if (!callerUserID) {
      setMessages([]);
      setNextPageToken(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    setLoadMoreError(false);
    try {
      const res = await fetchGuestbookMessages(callerUserID, {
        includeDownloadUrls,
        limit: GUESTBOOK_PAGE_SIZE,
      });
      setMessages(res.messages);
      setNextPageToken(res.nextPageToken);
      if (hasLoadedOnce.current) setResetNonce((n) => n + 1);
      hasLoadedOnce.current = true;
    } catch (err: unknown) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Error loading guestbook");
    } finally {
      setLoading(false);
    }
  }, [callerUserID, includeDownloadUrls]);

  useEffect(() => {
    fetchFirstPage();
  }, [fetchFirstPage, refreshTrigger]);

  const loadMore = useCallback(async () => {
    if (!callerUserID || !nextPageToken || loadingMore) return;
    setLoadingMore(true);
    setLoadMoreError(false);
    try {
      const res = await fetchGuestbookMessages(callerUserID, {
        includeDownloadUrls,
        limit: GUESTBOOK_PAGE_SIZE,
        pageToken: nextPageToken,
      });
      setMessages((prev) => dedupeById([...prev, ...res.messages]));
      setNextPageToken(res.messages.length === 0 ? null : res.nextPageToken);
      setLoadingMore(false);
    } catch (err: unknown) {
      if (err instanceof Error && err.message === "Invalid pageToken.") {
        setLoadingMore(false);
        void fetchFirstPage();
        return;
      }
      console.error(err);
      setLoadingMore(false);
      setLoadMoreError(true);
    }
  }, [callerUserID, nextPageToken, loadingMore, includeDownloadUrls, fetchFirstPage]);

  return {
    messages,
    loading,
    loadingMore,
    error,
    loadMoreError,
    hasMore: nextPageToken !== null,
    resetNonce,
    refetch: fetchFirstPage,
    loadMore,
  };
}
