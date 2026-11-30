import { useCallback, useEffect, useRef } from "react";

interface UseInfiniteScrollOpts {
  hasMore: boolean;
  loadingMore: boolean;
  error: boolean;
  onLoadMore: () => void;
  rootMargin?: string;
}

// Ref-based IntersectionObserver wrapper for a list sentinel. Returns a ref
// callback to attach to the sentinel element. When the sentinel scrolls into
// view (expanded by rootMargin so the next page starts loading early) it fires
// onLoadMore. It also re-fires when loadingMore transitions true -> false while
// the sentinel is still on screen, so a first page (or filtered list) that
// doesn't fill the viewport keeps pulling pages until it does or the list is
// exhausted.
export default function useInfiniteScroll(
  opts: UseInfiniteScrollOpts
): (node: HTMLElement | null) => void {
  const { hasMore, loadingMore, error, onLoadMore, rootMargin = "600px" } = opts;

  // Keep the latest values in refs so the observer isn't rebuilt every render.
  const optsRef = useRef({ hasMore, loadingMore, error, onLoadMore });
  optsRef.current = { hasMore, loadingMore, error, onLoadMore };

  const nodeRef = useRef<HTMLElement | null>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const isIntersectingRef = useRef(false);

  const maybeLoadMore = useCallback(() => {
    const { hasMore: h, loadingMore: l, error: e, onLoadMore: cb } = optsRef.current;
    if (isIntersectingRef.current && h && !l && !e) {
      cb();
    }
  }, []);

  const setNode = useCallback(
    (node: HTMLElement | null) => {
      if (observerRef.current) {
        observerRef.current.disconnect();
        observerRef.current = null;
      }
      nodeRef.current = node;
      isIntersectingRef.current = false;
      if (!node) return;

      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            isIntersectingRef.current = entry.isIntersecting;
          }
          maybeLoadMore();
        },
        { rootMargin }
      );
      observer.observe(node);
      observerRef.current = observer;
    },
    [maybeLoadMore, rootMargin]
  );

  // Viewport-fill loop: when a page settles and the sentinel is still on screen,
  // pull the next one.
  useEffect(() => {
    if (!loadingMore) {
      maybeLoadMore();
    }
  }, [loadingMore, maybeLoadMore]);

  useEffect(() => {
    return () => {
      if (observerRef.current) observerRef.current.disconnect();
    };
  }, []);

  return setNode;
}
