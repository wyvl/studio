import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import {
  AppNotification,
  fetchNotifications,
  markNotificationsRead,
} from "../utils/notifications";
import { fetchMediaItemsByIds } from "../utils/photoTokenManager";

const POLL_INTERVAL_MS = 45_000;
const PAGE_SIZE = 30;

export interface NotificationsState {
  notifications: AppNotification[];
  unreadCount: number;
  loading: boolean;
  error: string | null;
  nextPageToken: string | null;
  thumbUrlByMediaItemId: Record<string, string>;
  refetch: () => Promise<void>;
  loadMore: () => Promise<void>;
  markRead: (ids: string[]) => void;
  markAllRead: () => void;
}

// Newest-first by createdAt. Deterministic backend ids mean a re-surfaced
// notification just replaces its old copy and moves up.
function mergeById(incoming: AppNotification[], existing: AppNotification[]): AppNotification[] {
  const incomingIds = new Set(incoming.map((n) => n.id));
  const merged = [...incoming, ...existing.filter((n) => !incomingIds.has(n.id))];
  merged.sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0));
  return merged;
}

// Context-provider shape following usePhotoPosts.ts / CurrentUserProvider: the state
// hook lives here, the thin provider in ./NotificationsProvider.
export function useNotificationsState(callerUserID?: string): NotificationsState {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [nextPageToken, setNextPageToken] = useState<string | null>(null);
  const [thumbUrlByMediaItemId, setThumbUrlByMediaItemId] = useState<Record<string, string>>({});

  const resolveThumbs = useCallback(async (notifs: AppNotification[]) => {
    const ids = [...new Set(notifs.map((n) => n.postMediaItemId).filter(Boolean))];
    if (ids.length === 0) return;
    try {
      const media = await fetchMediaItemsByIds(ids);
      setThumbUrlByMediaItemId((prev) => {
        const next = { ...prev };
        for (const [id, m] of media) next[id] = m.baseUrl;
        return next;
      });
    } catch (err) {
      console.error("Error resolving notification thumbnails:", err);
    }
  }, []);

  const refetch = useCallback(async () => {
    if (!callerUserID) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetchNotifications({ callerUserID, limit: PAGE_SIZE });
      setNotifications(res.notifications);
      setNextPageToken(res.nextPageToken);
      setUnreadCount(res.unreadCount);
      void resolveThumbs(res.notifications);
    } catch (err: unknown) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Couldn't load notifications");
    } finally {
      setLoading(false);
    }
  }, [callerUserID, resolveThumbs]);

  // Latest-value ref so the interval/listeners don't need to be torn down and
  // rebuilt every render.
  const pollRef = useRef<() => void>(() => {});
  pollRef.current = () => {
    if (!callerUserID) return;
    fetchNotifications({ callerUserID, limit: PAGE_SIZE })
      .then((res) => {
        setNotifications((prev) => mergeById(res.notifications, prev));
        setNextPageToken((prev) => prev ?? res.nextPageToken);
        setUnreadCount(res.unreadCount);
        void resolveThumbs(res.notifications);
      })
      .catch((err) => console.error("Notification poll failed:", err));
  };

  useEffect(() => {
    if (!callerUserID) {
      setNotifications([]);
      setUnreadCount(0);
      setNextPageToken(null);
      return;
    }
    void refetch();
  }, [callerUserID, refetch]);

  useEffect(() => {
    if (!callerUserID) return;

    let intervalId: ReturnType<typeof setInterval> | null = null;
    const startInterval = () => {
      if (intervalId != null) return;
      intervalId = setInterval(() => {
        if (document.visibilityState === "visible") pollRef.current();
      }, POLL_INTERVAL_MS);
    };
    const stopInterval = () => {
      if (intervalId != null) {
        clearInterval(intervalId);
        intervalId = null;
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        pollRef.current();
        startInterval();
      } else {
        stopInterval();
      }
    };
    const onFocus = () => pollRef.current();

    startInterval();
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("focus", onFocus);

    return () => {
      stopInterval();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("focus", onFocus);
    };
  }, [callerUserID]);

  const loadMore = useCallback(async () => {
    if (!callerUserID || !nextPageToken) return;
    try {
      const res = await fetchNotifications({ callerUserID, limit: PAGE_SIZE, pageToken: nextPageToken });
      setNotifications((prev) => mergeById(prev, res.notifications));
      setNextPageToken(res.nextPageToken);
      setUnreadCount(res.unreadCount);
      void resolveThumbs(res.notifications);
    } catch (err) {
      console.error("Error loading more notifications:", err);
    }
  }, [callerUserID, nextPageToken, resolveThumbs]);

  const markRead = useCallback(
    (ids: string[]) => {
      if (!callerUserID || ids.length === 0) return;
      const idSet = new Set(ids);
      setNotifications((prev) =>
        prev.map((n) => (idSet.has(n.id) && !n.read ? { ...n, read: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - ids.length));
      markNotificationsRead({ callerUserID, ids })
        .then((res) => setUnreadCount(res.unreadCount))
        .catch((err) => console.error("markRead failed:", err));
    },
    [callerUserID]
  );

  const markAllRead = useCallback(() => {
    if (!callerUserID) return;
    setNotifications((prev) => prev.map((n) => (n.read ? n : { ...n, read: true })));
    setUnreadCount(0);
    markNotificationsRead({ callerUserID, all: true })
      .then((res) => setUnreadCount(res.unreadCount))
      .catch((err) => console.error("markAllRead failed:", err));
  }, [callerUserID]);

  return {
    notifications,
    unreadCount,
    loading,
    error,
    nextPageToken,
    thumbUrlByMediaItemId,
    refetch,
    loadMore,
    markRead,
    markAllRead,
  };
}

export const NotificationsContext = createContext<NotificationsState | null>(null);

export default function useNotifications(): NotificationsState {
  const ctx = useContext(NotificationsContext);
  if (!ctx) {
    throw new Error("useNotifications must be used within a NotificationsProvider");
  }
  return ctx;
}
