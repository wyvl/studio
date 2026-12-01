import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Search, X } from "lucide-react";
import { ResolvedPhotoPost } from "../../hooks/usePhotoPosts";
import useAllHashTags from "../../hooks/useAllHashTags";
import useCurrentUser from "../../hooks/useCurrentUser";
import LoadingState from "../../../shared/wedding/components/LoadingState";
import GalleryFilterBar, { GalleryFilter } from "./GalleryFilterBar";
import { PhotoPost } from "../../utils/photoPosts";
import { GALLERY_THUMB, mediaUrl } from "../../utils/mediaCache";
import { Story, StoryPerson } from "../../utils/stories";
import Post from "../post/Post";
import LoadMoreSentinel from "../common/LoadMoreSentinel";

interface GalleryViewProps {
  photos: ResolvedPhotoPost[];
  loading: boolean;
  error: string | null;
  hasMore: boolean;
  loadingMore: boolean;
  loadMoreError: boolean;
  onLoadMore: () => void;
  callerUserID?: string;
  callerPermissions?: string[];
  storiesByPostId?: Record<string, Story[]>;
  onLikeToggled: (photoPostId: string, likeCount: number, liked: boolean) => void;
  onCommentCountChanged: (photoPostId: string, commentCount: number) => void;
  onEdited?: (post: PhotoPost) => void;
  onDeleted?: (photoPostId: string) => void;
  onAttachStory?: (photoPostId: string, person: StoryPerson) => Promise<void>;
  onDetachStory?: (storyId: string) => Promise<void>;
  // photoPostIds the caller has nominated for at least one prize.
  nominatedPostIds?: Set<string>;
  // Fired after the caller changes their prize nominations from a post's sheet.
  onVoteChanged?: () => void;
  onReady?: () => void;
  // Server-side filtering: a filtered re-fetch is in flight / failed, and the
  // callback that kicks one off when the pills change.
  filtering: boolean;
  filterError: string | null;
  onFilterChange: (params: { mentionedUserIDs: string[]; hashTags: string[] }) => void;
}

const GalleryView: React.FC<GalleryViewProps> = ({
  photos,
  loading,
  error,
  hasMore,
  loadingMore,
  loadMoreError,
  onLoadMore,
  callerUserID,
  callerPermissions,
  storiesByPostId,
  onLikeToggled,
  onCommentCountChanged,
  onEdited,
  onDeleted,
  onAttachStory,
  onDetachStory,
  nominatedPostIds,
  onVoteChanged,
  onReady,
  filtering,
  filterError,
  onFilterChange,
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const expandedIdRef = useRef<string | null>(null);
  expandedIdRef.current = expandedId;
  const [failedIds, setFailedIds] = useState<Set<string>>(new Set());
  // Tiles whose thumbnail has decoded; the rest show a shimmer placeholder.
  const [loadedIds, setLoadedIds] = useState<Set<string>>(new Set());
  const [filters, setFilters] = useState<GalleryFilter[]>([]);
  const [showSearch, setShowSearch] = useState(false);
  const itemRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  // Kick off the predefined-hashtag fetch the moment the gallery mounts, so the
  // filter pills are ready before the search FAB is ever tapped.
  const { userId } = useCurrentUser();
  const { hashTags: allHashTags, ready: filterBarReady } = useAllHashTags(userId);

  // The grid renders progressively (each tile shows a shimmer until its thumbnail
  // decodes); tell the parent to snap scroll to the top once the list is in - once.
  const readyFired = useRef(false);
  useEffect(() => {
    if (!loading && !readyFired.current) {
      readyFired.current = true;
      onReady?.();
    }
  }, [loading, onReady]);

  // Server-side filtering is scoped to this mounted Gallery view - reset the
  // backend query on mount so the pills and the fetched list can't disagree
  // after a remount (switching tabs unmounts GalleryView).
  useEffect(() => {
    onFilterChange({ mentionedUserIDs: [], hashTags: [] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Snap back to the top once fresh filtered results land.
  const wasFiltering = useRef(filtering);
  useEffect(() => {
    if (wasFiltering.current && !filtering) window.scrollTo({ top: 0, behavior: "auto" });
    wasFiltering.current = filtering;
  }, [filtering]);

  const applyFilters = (next: GalleryFilter[]) => {
    setFilters(next);
    onFilterChange({
      mentionedUserIDs: next.filter((f) => f.type === "mention").map((f) => f.id),
      hashTags: next.filter((f) => f.type === "hashtag").map((f) => f.id),
    });
  };

  const loadedPhotos = photos.filter((photo) => !failedIds.has(photo.id));

  const galleryHashTags = Array.from(
    new Set(loadedPhotos.flatMap((photo) => photo.hashTags ?? []))
  );

  // Filtering is done by the backend now; the grid renders exactly what it's given.
  const averageLikes =
    loadedPhotos.reduce((sum, photo) => sum + (photo.likeCount ?? 0), 0) /
    (loadedPhotos.length || 1);

  if (loading) {
    return <div className="p-24 text-center"><LoadingState isColored/></div>;
  }

  if (error) {
    return <div className="p-4 text-center text-red-500">Error: {error}</div>;
  }

  const filtersActive = filters.length > 0;

  // A genuinely empty album - not just an over-narrow filter.
  if (loadedPhotos.length === 0 && !filtersActive && !filtering && !filterError) {
    return <div className="px-4 pt-40 text-center text-gray-500">No photos in the album yet.</div>;
  }

  const searchOpen = showSearch || filtersActive;

  // Keep the filter bar mounted as soon as the gallery renders (not just when
  // the search FAB is tapped) so it can fetch its hashtags up front; just hide
  // it until the user opens search.
  const filterBar = (
    <div className={searchOpen ? undefined : "hidden"}>
      <GalleryFilterBar
        galleryHashTags={galleryHashTags}
        allHashTags={allHashTags}
        selected={filters}
        onChange={applyFilters}
      />
    </div>
  );

  // Only offer the search FAB once the filter bar has finished preloading, so
  // tapping it never opens an empty pill list.
  const searchFab = filterBarReady ? (
    <button
      type="button"
      onClick={() => {
        if (searchOpen) {
          setShowSearch(false);
          applyFilters([]);
        } else {
          setShowSearch(true);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      }}
      aria-label={searchOpen ? "Hide search" : "Search photos"}
      className="fixed bottom-2 right-3 z-40 flex h-10 w-10 items-center backdrop-blur-xs border border-sky-300/60 bg-sky-400/40 justify-center rounded-full text-white shadow-md"
    >
      {searchOpen ? <X size={20} /> : <Search size={20} />}
    </button>
  ) : null;

  // Bring the expanded post fully into view, but only if part of it is clipped
  // by the fixed header, the floating bottom nav, or the viewport edges - and
  // scroll the minimum distance needed to do it.
  const ensureFullyVisible = (id: string) => {
    const el = itemRefs.current.get(id);
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const headerEl = document.getElementById("event-header");
    const navEl = document.getElementById("event-bottom-nav");
    const topBound = headerEl ? headerEl.getBoundingClientRect().bottom : 0;
    const bottomBound = navEl ? navEl.getBoundingClientRect().top : window.innerHeight;
    const tallerThanViewport = rect.height > bottomBound - topBound;

    let delta = 0;
    if (rect.top < topBound || tallerThanViewport) {
      delta = rect.top - topBound;
    } else if (rect.bottom > bottomBound) {
      delta = rect.bottom - bottomBound;
    } else {
      return; // already fully visible
    }
    window.scrollBy({ top: delta, behavior: "smooth" });
  };

  const handleClick = (id: string) => {
    const nextExpandedId = expandedId === id ? null : id;
    setExpandedId(nextExpandedId);
    if (nextExpandedId) {
      // Fallback in case the layout animation's completion callback doesn't fire.
      setTimeout(() => {
        if (expandedIdRef.current === nextExpandedId) ensureFullyVisible(nextExpandedId);
      }, 500);
    }
  };

  const COLUMNS = 3;
  const occupied = new Set<string>();
  let cursorRow = 1;
  let cursorCol = 1;
  let lastRow = 1;
  for (const item of loadedPhotos) {
    const isPopular = (item.likeCount ?? 0) > averageLikes;
    const isExpanded = expandedId === item.id;
    const width = isExpanded ? COLUMNS : isPopular ? 2 : 1;
    const height = isExpanded ? 1 : isPopular ? 2 : 1;

    let placedRow = -1;
    let placedCol = -1;
    for (let row = cursorRow; placedRow === -1; row++) {
      const startCol = row === cursorRow ? cursorCol : 1;
      for (let col = startCol; col + width - 1 <= COLUMNS; col++) {
        let fits = true;
        for (let r = row; r < row + height && fits; r++) {
          for (let c = col; c < col + width; c++) {
            if (occupied.has(`${r},${c}`)) fits = false;
          }
        }
        if (fits) {
          placedRow = row;
          placedCol = col;
          break;
        }
      }
    }
    for (let r = placedRow; r < placedRow + height; r++) {
      for (let c = placedCol; c < placedCol + width; c++) {
        occupied.add(`${r},${c}`);
      }
    }
    cursorRow = placedRow;
    cursorCol = placedCol + width;
    lastRow = Math.max(lastRow, placedRow + height - 1);
  }
  const emptyCells: { row: number; col: number }[] = [];
  for (let row = 1; row <= lastRow; row++) {
    for (let col = 1; col <= COLUMNS; col++) {
      if (!occupied.has(`${row},${col}`)) emptyCells.push({ row, col });
    }
  }

  return (
    <div>
      {searchFab}
      {filterBar}
      {filtering ? (
        <div className="p-16 text-center">
          <LoadingState isColored />
        </div>
      ) : filterError ? (
        <div className="px-4 pt-16 pb-12 text-center text-gray-500">{filterError}</div>
      ) : loadedPhotos.length === 0 ? (
        <div className="px-4 pt-24 pb-16 text-center text-gray-500">
          No photos match these filters.
        </div>
      ) : (
    <div className="grid grid-cols-3 gap-0.5 p-0.5">
      {loadedPhotos.map((item) => {
        const isPopular = (item.likeCount ?? 0) > averageLikes;
        const isExpanded = expandedId === item.id;
        return (
          <motion.div
            key={item.id}
            layout
            transition={{ type: "spring", duration: 0.45, ease: [0.4, 0, 0.2, 1] }}
            onLayoutAnimationComplete={() => {
              if (expandedIdRef.current === item.id) ensureFullyVisible(item.id);
            }}
            ref={(el) => {
              if (el) itemRefs.current.set(item.id, el);
              else itemRefs.current.delete(item.id);
            }}
            className={`relative overflow-hidden ${
              isExpanded ? "col-span-3" : `aspect-square ${isPopular ? "col-span-2 row-span-2" : ""}`
            }`}
            onClick={() => handleClick(item.id)}
          >
            {isExpanded ? (
              <div onClick={(e) => e.stopPropagation()}>
              <Post
                item={{ ...item, nominatedByCaller: nominatedPostIds?.has(item.id) }}
                uploadedByUser={item.uploadedByUser}
                callerUserID={callerUserID}
                callerPermissions={callerPermissions}
                attachedStories={storiesByPostId?.[item.id] ?? []}
                onVoteChanged={onVoteChanged}
                onLikeToggled={onLikeToggled}
                onCommentCountChanged={onCommentCountChanged}
                onEdited={onEdited}
                onDeleted={onDeleted}
                onAttachStory={onAttachStory ? (person) => onAttachStory(item.id, person) : undefined}
                onDetachStory={onDetachStory}
              />
              </div>
            ) : (
              <>
                {!loadedIds.has(item.id) && (
                  <div className="absolute inset-0 shimmer" />
                )}
                <motion.img
                  layout
                  transition={{ type: "spring", duration: 0.45, ease: [0.4, 0, 0.2, 1] }}
                  // Loads through the media-cache service worker: served from Cache
                  // Storage on a hit (no request to Google), cached on a miss.
                  src={mediaUrl(item.mediaItemId, item.baseUrl, GALLERY_THUMB) ?? undefined}
                  alt="Wedding moment"
                  loading="lazy"
                  draggable={false}
                  ref={(el: HTMLImageElement | null) => {
                    // Cache Storage hit: `load` can fire before React attaches onLoad.
                    if (el?.complete && el.naturalWidth > 0 && !loadedIds.has(item.id)) {
                      setLoadedIds((prev) => new Set(prev).add(item.id));
                    }
                  }}
                  onLoad={() =>
                    setLoadedIds((prev) => {
                      const next = new Set(prev);
                      next.add(item.id);
                      return next;
                    })
                  }
                  onError={() =>
                    setFailedIds((prev) => {
                      const next = new Set(prev);
                      next.add(item.id);
                      return next;
                    })
                  }
                  className={`select-none [-webkit-user-drag:none] w-full h-full object-cover transition-opacity duration-300 ${
                    loadedIds.has(item.id) ? "opacity-100" : "opacity-0"
                  }`}
                />
              </>
            )}
          </motion.div>
        );
      })}
      {emptyCells.map(({ row, col }, i) => (
        <div
          key={`empty-${row}-${col}`}
          className="aspect-square flex items-center justify-center"
          style={{
            gridRow: row,
            gridColumn: col,
            backgroundColor: i % 2 === 0 ? "#c4dee7" : "#93d0df",
          }}
        >
          <p className="text-center sacramento-regular text-white text-5xl font-bold mt-3 -ml-1">{i % 2 === 0 ? "D" : "D"}</p>
        </div>
      ))}
    </div>
      )}
      {!filtering && !filterError && loadedPhotos.length > 0 && (
        <LoadMoreSentinel
          hasMore={hasMore}
          loadingMore={loadingMore}
          error={loadMoreError}
          onLoadMore={onLoadMore}
        />
      )}
    </div>
  );
};

export default GalleryView;
