import { AppNotification } from "../../utils/notifications";
import { NOTIFICATION_THUMB } from "../../utils/mediaCache";
import { formatRelativeTime } from "../../utils/relativeTime";
import CachedImage from "../common/CachedImage";

interface NotificationRowProps {
  notification: AppNotification;
  /** Google Photos baseUrl for the post's media item, or null if not resolved yet. */
  thumbBaseUrl: string | null;
  onClick: () => void;
}

const actionText = (n: AppNotification): string => {
  switch (n.type) {
    case "like":
      return "liked your photo";
    case "comment":
      return n.commentText ? `commented: ${n.commentText}` : "commented on your photo";
    case "mention":
      return "mentioned you in a photo";
    case "vote":
      return n.prizeName
        ? `nominated your photo for ${n.prizeName}`
        : "nominated your photo for a prize";
    case "prizeWin":
      return n.prizeName
        ? `announced your photo as the winner of ${n.prizeName}`
        : "announced your photo as a prize winner";
  }
};

const NotificationRow: React.FC<NotificationRowProps> = ({ notification, thumbBaseUrl, onClick }) => {
  const { actor } = notification;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-lg px-2 py-3 text-left transition-colors ${
        notification.read ? "" : "bg-rose-50"
      }`}
    >
      <img
        src={actor.avatarUrl || "/wedding-event-app/user-pics/default.png"}
        alt={actor.name}
        onError={(e) => {
          const img = e.currentTarget as HTMLImageElement;
          if (!img.src.endsWith("/wedding-event-app/user-pics/default.png")) img.src = "/wedding-event-app/user-pics/default.png";
        }}
        className="h-10 w-10 shrink-0 rounded-full object-cover"
      />

      <div className="min-w-0 flex-1">
        <p className="text-sm text-gray-800">
          <span className="font-semibold">{actor.name}</span> {actionText(notification)}
        </p>
        <p className="mt-0.5 text-xs text-gray-400">{formatRelativeTime(notification.createdAt)}</p>
      </div>

      {thumbBaseUrl && (
        <CachedImage
          mediaItemId={notification.postMediaItemId}
          baseUrl={thumbBaseUrl}
          suffix={NOTIFICATION_THUMB}
          alt=""
          wrapperClassName="h-11 w-11 shrink-0 rounded"
          className="h-full w-full object-cover"
        />
      )}
    </button>
  );
};

export default NotificationRow;
