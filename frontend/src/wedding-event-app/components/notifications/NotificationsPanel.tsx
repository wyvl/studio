import useNotifications from "../../hooks/useNotifications";
import NotificationRow from "./NotificationRow";

interface NotificationsPanelProps {
  onNavigateToPost?: (photoPostId: string, opts?: { openComments?: boolean }) => void;
}

const NotificationsPanel: React.FC<NotificationsPanelProps> = ({ onNavigateToPost }) => {
  const {
    notifications,
    loading,
    error,
    nextPageToken,
    thumbUrlByMediaItemId,
    refetch,
    loadMore,
  } = useNotifications();

  if (loading && notifications.length === 0) {
    return (
      <div className="space-y-3 py-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 px-2 py-3">
            <div className="h-10 w-10 shrink-0 animate-pulse rounded-full bg-gray-200" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-3/4 animate-pulse rounded bg-gray-200" />
              <div className="h-2 w-1/3 animate-pulse rounded bg-gray-200" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error && notifications.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-12 text-center">
        <p className="text-sm text-gray-500">Couldn't load notifications</p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="rounded-full bg-gray-800 px-4 py-1.5 text-sm text-white hover:opacity-90"
        >
          Retry
        </button>
      </div>
    );
  }

  if (notifications.length === 0) {
    return <p className="text-center text-gray-400 text-sm py-12">No notifications yet.</p>;
  }

  return (
    <div className="-mx-2">
      {notifications.map((n) => (
        <NotificationRow
          key={n.id}
          notification={n}
          thumbBaseUrl={thumbUrlByMediaItemId[n.postMediaItemId] ?? null}
          onClick={() =>
            onNavigateToPost?.(n.photoPostId, { openComments: n.type === "comment" })
          }
        />
      ))}

      {nextPageToken && (
        <div className="px-2 py-4 text-center">
          <button
            type="button"
            onClick={() => void loadMore()}
            className="rounded-full border border-gray-200 px-4 py-1.5 text-sm text-gray-600 hover:bg-gray-50"
          >
            Load more
          </button>
        </div>
      )}
    </div>
  );
};

export default NotificationsPanel;
