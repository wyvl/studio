import useInfiniteScroll from "../../hooks/useInfiniteScroll";

interface LoadMoreSentinelProps {
  hasMore: boolean;
  loadingMore: boolean;
  error: boolean;
  onLoadMore: () => void;
  endLabel?: string;
  endClassName?: string;
}

// Shared infinite-scroll trigger + status row at the end of a list. The invisible
// sentinel <div> is what the IntersectionObserver watches; the row below it shows
// the current state (loading spinner / retry button / end-of-list label).
const LoadMoreSentinel: React.FC<LoadMoreSentinelProps> = ({
  hasMore,
  loadingMore,
  error,
  onLoadMore,
  endLabel = "You're all caught up",
  endClassName = "text-gray-400",
}) => {
  const setSentinel = useInfiniteScroll({ hasMore, loadingMore, error, onLoadMore });

  return (
    <div className="w-full">
      <div ref={setSentinel} aria-hidden className="h-px w-full" />
      {loadingMore && (
        <div className="flex justify-center py-4">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-gray-300 border-t-gray-500" />
        </div>
      )}
      {error && !loadingMore && (
        <div className="py-4 text-center">
          <button
            type="button"
            onClick={onLoadMore}
            className="rounded-full border border-gray-200 px-4 py-1.5 text-sm text-gray-600 hover:bg-gray-50"
          >
            Tap to retry
          </button>
        </div>
      )}
      {!hasMore && !loadingMore && !error && (
        <p className={`py-6 text-center text-sm ${endClassName}`}>{endLabel}</p>
      )}
    </div>
  );
};

export default LoadMoreSentinel;
