import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { fetchPhotoPosts, PhotoPost } from "../utils/photoPosts";
import { fetchMediaItemsByIds } from "../utils/photoTokenManager";

export interface ResolvedPhotoPost extends PhotoPost {
  baseUrl: string | null;
  mediaType: string | null;
  videoStatus: string | null;
}

export interface GalleryFilterParams {
  mentionedUserIDs: string[];
  hashTags: string[];
}

export interface PhotoPostsState {
  feedPosts: ResolvedPhotoPost[];
  galleryPosts: ResolvedPhotoPost[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  updateLike: (photoPostId: string, likeCount: number, liked: boolean) => void;
  updateCommentCount: (photoPostId: string, commentCount: number) => void;
  updatePost: (photoPostId: string, patch: Partial<ResolvedPhotoPost>) => void;
  removePost: (photoPostId: string) => void;
  // Pagination — Feed and Gallery paginate independently over the shared store.
  feedHasMore: boolean;
  feedLoadingMore: boolean;
  feedLoadMoreError: boolean;
  loadMoreFeed: () => void;
  galleryHasMore: boolean;
  galleryLoadingMore: boolean;
  galleryLoadMoreError: boolean;
  loadMoreGallery: () => void;
  // Gallery filtering is server-side. setGalleryFilter re-queries the gallery's
  // first page with the mention/hashtag params and replaces the list; Feed keeps
  // its own order/token and is untouched.
  galleryFilter: GalleryFilterParams;
  setGalleryFilter: (next: GalleryFilterParams) => void;
  galleryFiltering: boolean;
  galleryFilterError: string | null;
  // Bumped at the end of every successful fetchAll() past the first, so views can
  // snap their scroll position back to the top after a refresh.
  listResetNonce: number;
}

const FEED_PAGE_SIZE = 5;
const GALLERY_FIRST_PAGE_SIZE = 18;
const GALLERY_PAGE_SIZE = 12;

function resolvePost(p: PhotoPost, mediaById: Map<string, { baseUrl: string; mimeType: string; videoStatus: string | null }>): ResolvedPhotoPost {
  return {
    ...p,
    baseUrl: mediaById.get(p.mediaItemId)?.baseUrl ?? null,
    mediaType: mediaById.get(p.mediaItemId)?.mimeType ?? null,
    videoStatus: mediaById.get(p.mediaItemId)?.videoStatus ?? null,
  };
}

// Shared source of truth for Feed and Gallery. Both views derive their (differently
// sorted) lists from one postsById map, so a like/comment/edit/delete in one view is
// immediately reflected in the other. Both orderings are fetched on mount so switching
// between Feed and Gallery is instant, and each list follows its own nextPageToken.
export function usePhotoPostsState(callerUserID?: string): PhotoPostsState {
  const [postsById, setPostsById] = useState<Record<string, ResolvedPhotoPost>>({});
  const [feedOrder, setFeedOrder] = useState<string[]>([]);
  const [galleryOrder, setGalleryOrder] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [feedNextPageToken, setFeedNextPageToken] = useState<string | null>(null);
  const [galleryNextPageToken, setGalleryNextPageToken] = useState<string | null>(null);
  const [feedLoadingMore, setFeedLoadingMore] = useState<boolean>(false);
  const [galleryLoadingMore, setGalleryLoadingMore] = useState<boolean>(false);
  const [feedLoadMoreError, setFeedLoadMoreError] = useState<boolean>(false);
  const [galleryLoadMoreError, setGalleryLoadMoreError] = useState<boolean>(false);
  const [listResetNonce, setListResetNonce] = useState<number>(0);

  const [galleryFilter, setGalleryFilterState] = useState<GalleryFilterParams>({
    mentionedUserIDs: [],
    hashTags: [],
  });
  const [galleryFiltering, setGalleryFiltering] = useState<boolean>(false);
  const [galleryFilterError, setGalleryFilterError] = useState<string | null>(null);
  const galleryFilterRef = useRef<GalleryFilterParams>(galleryFilter);
  // Bumped on every change to what the gallery query is (filter change, full
  // refetch) so a slower in-flight gallery fetch can tell it's stale and not apply.
  const galleryQueryId = useRef(0);
  // Bumped every time fetchAll starts. A superseded fetchAll (e.g. the double
  // invoke under StrictMode, or callerUserID changing mid-flight) must not write
  // anything back - including flipping `loading` off, which would briefly expose
  // an empty list before the live fetch lands.
  const fetchAllId = useRef(0);

  // Latest postsById, for the media-resolve retry loop (which patches unresolved
  // media across the whole store without discarding paginated history).
  const postsByIdRef = useRef(postsById);
  useEffect(() => {
    postsByIdRef.current = postsById;
  }, [postsById]);

  // Google Photos sometimes hasn't indexed a just-uploaded media item yet, so its
  // baseUrl resolves to null on the refetch fired right after posting. Retry a few
  // times so a new Post shows up on its own instead of needing a manual refresh.
  const retryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasFetchedOnce = useRef(false);

  const pumpMediaRetry = useCallback(async (attempt = 0) => {
    const current = postsByIdRef.current;
    const unresolved = Object.values(current).filter(
      (p) => !p.baseUrl || (p.videoStatus != null && p.videoStatus !== "READY")
    );
    if (unresolved.length === 0) {
      if (retryTimer.current) clearTimeout(retryTimer.current);
      return;
    }

    try {
      const mediaById = await fetchMediaItemsByIds(unresolved.map((p) => p.mediaItemId));
      setPostsById((prev) => {
        const next = { ...prev };
        for (const p of unresolved) {
          const m = mediaById.get(p.mediaItemId);
          if (m && prev[p.id]) {
            next[p.id] = {
              ...prev[p.id],
              baseUrl: m.baseUrl,
              mediaType: m.mimeType,
              videoStatus: m.videoStatus,
            };
          }
        }
        return next;
      });
    } catch (err) {
      console.error(err);
    }

    if (retryTimer.current) clearTimeout(retryTimer.current);
    if (attempt < 20) {
      retryTimer.current = setTimeout(() => void pumpMediaRetry(attempt + 1), 5000);
    }
  }, []);

  // Re-query the gallery's first page for `filter` and replace galleryOrder with the
  // result. Feed is left alone. loadMoreGallery carries the same params so paging
  // stays inside the filtered set.
  const runGalleryQuery = useCallback(
    async (filter: GalleryFilterParams) => {
      const queryId = ++galleryQueryId.current;
      setGalleryFiltering(true);
      setGalleryFilterError(null);
      setGalleryLoadMoreError(false);
      try {
        const res = await fetchPhotoPosts({
          callerUserID,
          sort: "mediaCreationTimeAsc",
          limit: GALLERY_FIRST_PAGE_SIZE,
          mentionedUserIDs: filter.mentionedUserIDs,
          hashTags: filter.hashTags,
        });
        if (galleryQueryId.current !== queryId) return;
        const mediaById = await fetchMediaItemsByIds(res.photoPosts.map((p) => p.mediaItemId));
        if (galleryQueryId.current !== queryId) return;
        setPostsById((prev) => {
          const next = { ...prev };
          for (const p of res.photoPosts) if (!next[p.id]) next[p.id] = resolvePost(p, mediaById);
          return next;
        });
        setGalleryOrder(res.photoPosts.map((p) => p.id));
        setGalleryNextPageToken(res.photoPosts.length === 0 ? null : res.nextPageToken);
        void pumpMediaRetry(0);
      } catch (err: unknown) {
        if (galleryQueryId.current !== queryId) return;
        console.error(err);
        setGalleryFilterError(err instanceof Error ? err.message : "Couldn't apply that filter.");
      } finally {
        if (galleryQueryId.current === queryId) setGalleryFiltering(false);
      }
    },
    [callerUserID, pumpMediaRetry]
  );

  const setGalleryFilter = useCallback(
    (next: GalleryFilterParams) => {
      const cur = galleryFilterRef.current;
      const unchanged =
        cur.mentionedUserIDs.length === next.mentionedUserIDs.length &&
        cur.hashTags.length === next.hashTags.length &&
        cur.mentionedUserIDs.every((x) => next.mentionedUserIDs.includes(x)) &&
        cur.hashTags.every((x) => next.hashTags.includes(x));
      if (unchanged) return;
      galleryFilterRef.current = next;
      setGalleryFilterState(next);
      void runGalleryQuery(next);
    },
    [runGalleryQuery]
  );

  const fetchAll = useCallback(async () => {
    const runId = ++fetchAllId.current;
    setLoading(true);
    setError(null);
    try {
      // A full refetch supersedes any in-flight filtered gallery query.
      const galleryQuery = ++galleryQueryId.current;
      const activeFilter = galleryFilterRef.current;
      const [feed, gallery] = await Promise.all([
        fetchPhotoPosts({ callerUserID, sort: "uploadedAtDesc", limit: FEED_PAGE_SIZE }),
        fetchPhotoPosts({
          callerUserID,
          sort: "mediaCreationTimeAsc",
          limit: GALLERY_FIRST_PAGE_SIZE,
          mentionedUserIDs: activeFilter.mentionedUserIDs,
          hashTags: activeFilter.hashTags,
        }),
      ]);

      const byId = new Map<string, PhotoPost>();
      for (const p of [...feed.photoPosts, ...gallery.photoPosts]) byId.set(p.id, p);

      const mediaById = await fetchMediaItemsByIds([...byId.values()].map((p) => p.mediaItemId));

      // A newer fetchAll started while this one was in flight - let it own the state.
      if (fetchAllId.current !== runId) return;

      const resolved: Record<string, ResolvedPhotoPost> = {};
      for (const p of byId.values()) resolved[p.id] = resolvePost(p, mediaById);

      setPostsById(resolved);
      postsByIdRef.current = resolved;
      setFeedOrder(feed.photoPosts.map((p) => p.id));
      setFeedNextPageToken(feed.nextPageToken);
      setFeedLoadingMore(false);
      setFeedLoadMoreError(false);
      // Skip the gallery writes if the filter changed while this refetch was in flight
      // (setGalleryFilter's runGalleryQuery will own the list in that case).
      if (galleryQueryId.current === galleryQuery) {
        setGalleryOrder(gallery.photoPosts.map((p) => p.id));
        setGalleryNextPageToken(gallery.nextPageToken);
        setGalleryLoadingMore(false);
        setGalleryLoadMoreError(false);
        setGalleryFiltering(false);
        setGalleryFilterError(null);
      }

      if (hasFetchedOnce.current) {
        setListResetNonce((n) => n + 1);
      }
      hasFetchedOnce.current = true;

      if (retryTimer.current) clearTimeout(retryTimer.current);
      void pumpMediaRetry(0);
    } catch (err: unknown) {
      if (fetchAllId.current !== runId) return;
      console.error(err);
      setError(err instanceof Error ? err.message : "Error loading photos");
    } finally {
      if (fetchAllId.current === runId) setLoading(false);
    }
  }, [callerUserID, pumpMediaRetry]);

  useEffect(() => {
    fetchAll();
    return () => {
      if (retryTimer.current) clearTimeout(retryTimer.current);
    };
  }, [fetchAll]);

  const refetch = useCallback(() => fetchAll(), [fetchAll]);

  const loadMoreFeed = useCallback(async () => {
    if (!feedNextPageToken || feedLoadingMore) return;
    setFeedLoadingMore(true);
    setFeedLoadMoreError(false);
    try {
      const res = await fetchPhotoPosts({
        callerUserID,
        sort: "uploadedAtDesc",
        limit: FEED_PAGE_SIZE,
        pageToken: feedNextPageToken,
      });
      const mediaById = await fetchMediaItemsByIds(res.photoPosts.map((p) => p.mediaItemId));
      setPostsById((prev) => {
        const next = { ...prev };
        for (const p of res.photoPosts) if (!next[p.id]) next[p.id] = resolvePost(p, mediaById);
        return next;
      });
      setFeedOrder((prev) => {
        const seen = new Set(prev);
        return [...prev, ...res.photoPosts.map((p) => p.id).filter((id) => !seen.has(id))];
      });
      setFeedNextPageToken(res.photoPosts.length === 0 ? null : res.nextPageToken);
      setFeedLoadingMore(false);
      void pumpMediaRetry(0);
    } catch (err: unknown) {
      if (err instanceof Error && err.message === "Invalid pageToken.") {
        setFeedLoadingMore(false);
        void fetchAll();
        return;
      }
      console.error(err);
      setFeedLoadingMore(false);
      setFeedLoadMoreError(true);
    }
  }, [callerUserID, feedNextPageToken, feedLoadingMore, fetchAll, pumpMediaRetry]);

  const loadMoreGallery = useCallback(async () => {
    if (!galleryNextPageToken || galleryLoadingMore) return;
    const queryId = galleryQueryId.current;
    setGalleryLoadingMore(true);
    setGalleryLoadMoreError(false);
    try {
      const res = await fetchPhotoPosts({
        callerUserID,
        sort: "mediaCreationTimeAsc",
        limit: GALLERY_PAGE_SIZE,
        pageToken: galleryNextPageToken,
        mentionedUserIDs: galleryFilter.mentionedUserIDs,
        hashTags: galleryFilter.hashTags,
      });
      // The gallery query changed under us (filter change / refetch) - drop this page.
      if (galleryQueryId.current !== queryId) {
        setGalleryLoadingMore(false);
        return;
      }
      const mediaById = await fetchMediaItemsByIds(res.photoPosts.map((p) => p.mediaItemId));
      if (galleryQueryId.current !== queryId) {
        setGalleryLoadingMore(false);
        return;
      }
      setPostsById((prev) => {
        const next = { ...prev };
        for (const p of res.photoPosts) if (!next[p.id]) next[p.id] = resolvePost(p, mediaById);
        return next;
      });
      setGalleryOrder((prev) => {
        const seen = new Set(prev);
        return [...prev, ...res.photoPosts.map((p) => p.id).filter((id) => !seen.has(id))];
      });
      setGalleryNextPageToken(res.photoPosts.length === 0 ? null : res.nextPageToken);
      setGalleryLoadingMore(false);
      void pumpMediaRetry(0);
    } catch (err: unknown) {
      if (err instanceof Error && err.message === "Invalid pageToken.") {
        setGalleryLoadingMore(false);
        void fetchAll();
        return;
      }
      console.error(err);
      setGalleryLoadingMore(false);
      setGalleryLoadMoreError(true);
    }
  }, [
    callerUserID,
    galleryNextPageToken,
    galleryLoadingMore,
    galleryFilter,
    fetchAll,
    pumpMediaRetry,
  ]);

  const updateLike = useCallback((id: string, likeCount: number, liked: boolean) => {
    setPostsById((prev) =>
      prev[id] ? { ...prev, [id]: { ...prev[id], likeCount, likedByCallerUserID: liked } } : prev
    );
  }, []);

  const updateCommentCount = useCallback((id: string, commentCount: number) => {
    setPostsById((prev) => (prev[id] ? { ...prev, [id]: { ...prev[id], commentCount } } : prev));
  }, []);

  const updatePost = useCallback((id: string, patch: Partial<ResolvedPhotoPost>) => {
    setPostsById((prev) => (prev[id] ? { ...prev, [id]: { ...prev[id], ...patch } } : prev));
  }, []);

  const removePost = useCallback((id: string) => {
    setPostsById((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    setFeedOrder((prev) => prev.filter((x) => x !== id));
    setGalleryOrder((prev) => prev.filter((x) => x !== id));
  }, []);

  const feedPosts = useMemo(
    () => feedOrder.map((id) => postsById[id]).filter(Boolean),
    [feedOrder, postsById]
  );
  const galleryPosts = useMemo(
    () => galleryOrder.map((id) => postsById[id]).filter(Boolean),
    [galleryOrder, postsById]
  );

  return {
    feedPosts,
    galleryPosts,
    loading,
    error,
    refetch,
    updateLike,
    updateCommentCount,
    updatePost,
    removePost,
    feedHasMore: feedNextPageToken !== null,
    feedLoadingMore,
    feedLoadMoreError,
    loadMoreFeed,
    galleryHasMore: galleryNextPageToken !== null,
    galleryLoadingMore,
    galleryLoadMoreError,
    loadMoreGallery,
    galleryFilter,
    setGalleryFilter,
    galleryFiltering,
    galleryFilterError,
    listResetNonce,
  };
}

export const PhotoPostsContext = createContext<PhotoPostsState | null>(null);

export default function usePhotoPosts(): PhotoPostsState {
  const ctx = useContext(PhotoPostsContext);
  if (!ctx) {
    throw new Error("usePhotoPosts must be used within a PhotoPostsProvider");
  }
  return ctx;
}
