import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import useGuestbook from "../../hooks/useGuestbook";
import useCurrentUser from "../../hooks/useCurrentUser";
import useGuestbookPhotoDownload from "../../hooks/useGuestbookPhotoDownload";
import { fetchAllGuestbookMessages } from "../../utils/guestbook";
import GuestbookForm from "./GuestbookForm";
import GuestbookCard from "./GuestbookCard";
import UserIDLoginForm from "../common/UserIDLoginForm";
import LoadingState from "../../../shared/wedding/components/LoadingState";
import LoadMoreSentinel from "../common/LoadMoreSentinel";

interface GuestbookPageProps {
  // Bumped by the parent when the Guestbook tab is re-tapped, to force a refetch.
  refreshNonce?: number;
}

const GuestbookPage: React.FC<GuestbookPageProps> = ({ refreshNonce = 0 }) => {
  const { userId, user, login, hasPermission } = useCurrentUser();
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const canDelete = hasPermission("canDeleteGuestbookMessage");
  const canDownload = hasPermission("canDownloadGuestbookPhotos");
  const { messages, loading, error, loadingMore, loadMoreError, hasMore, loadMore, resetNonce } =
    useGuestbook(userId, refreshTrigger + refreshNonce, canDownload);
  const { downloadOne, downloadAll, downloading, progress, error: downloadError } =
    useGuestbookPhotoDownload();
  const refresh = () => setRefreshTrigger((prev) => prev + 1);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [resetNonce]);

  // The full set may hold more downloadable photos than the pages loaded on
  // screen, so gate only on the permission — the handler pages through
  // everything before downloading.
  const canDownloadAll = canDownload;

  const handleDownloadAll = async () => {
    if (!userId) return;
    const all = await fetchAllGuestbookMessages(userId, { includeDownloadUrls: true });
    await downloadAll(all);
  };

  return (
    <div>
      {userId ? (
        <GuestbookForm userId={userId} onPosted={refresh} />
      ) : (
        <div className="text-center">
          <UserIDLoginForm
            title="Guestbook"
            label="Sign in with your user id to write a message on the guestbook"
            onSuccess={login}
          />
        </div>
      )}

      {canDownloadAll && (
        <div className="text-center py-3">
          <button
            type="button"
            onClick={() => void handleDownloadAll()}
            disabled={downloading}
            className="inline-flex items-center gap-2 rounded-full bg-white/90 text-gray-700 text-sm font-medium px-4 py-2 shadow disabled:opacity-60"
          >
            <Download size={16} />
            {downloading && progress
              ? `Downloading ${progress.current} of ${progress.total}...`
              : "Download all photos"}
          </button>
          {downloadError && (
            <p className="text-xs text-red-500 mt-1">{downloadError}</p>
          )}
        </div>
      )}

      {loading && (
        <div className="p-24 text-center"><LoadingState/></div>
      )}

      {error && <p className="text-center text-red-500 text-sm py-4">{error}</p>}

      {!loading && !error && messages.length === 0 && (
        <p className="p-24 text-center text-white text-sm font-semibold py-8 text-shadow-lg">No messages yet. Be the first to sign the guestbook!</p>
      )}

      <div className={`space-y-6 pb-4 ${loading ? "hidden" : ""}`}>
        {messages.map((message) => {
          const isOwnMessage =
            userId !== null &&
            message.fromUsers.some(
              (u) => u.id === userId || (user?.relatedUsers.some((ru) => ru.id === u.id) ?? false)
            );
          return (
            <GuestbookCard
              key={message.id}
              message={message}
              isOwnMessage={isOwnMessage}
              showDelete={isOwnMessage || canDelete}
              currentUserId={userId}
              onUpdated={refresh}
              onDownload={downloadOne}
            />
          );
        })}
        {messages.length > 0 && (
          <LoadMoreSentinel
            hasMore={hasMore}
            loadingMore={loadingMore}
            error={loadMoreError}
            onLoadMore={loadMore}
            endClassName="text-white"
          />
        )}
      </div>
    </div>
  );
};

export default GuestbookPage;
