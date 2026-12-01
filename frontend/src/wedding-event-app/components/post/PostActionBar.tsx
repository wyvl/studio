import { Heart, MessageCircle, Pencil, SquareCheck, Trash2 } from "lucide-react";
import { formatRelativeTime } from "../../utils/relativeTime";

interface PostActionBarProps {
  uploader?: { name: string; avatarUrl: string | null };
  uploadedAt?: string | null;
  // Blurred copy of the photo behind the bar.
  blurBgUrl?: string;
  isDraft: boolean;
  draftDisabled?: boolean;
  onDeleteDraft?: () => void;
  callerUserID?: string;
  showEdit: boolean;
  onEdit: () => void;
  nominated: boolean;
  onOpenVotes: (e: React.MouseEvent) => void;
  commentCount: number;
  onOpenComments: (e: React.MouseEvent) => void;
  liked: boolean;
  likeCount: number;
  isLiking: boolean;
  onToggleLike: () => void;
}

// The strip under a post's media: uploader on the left, actions on the right
// (or just "delete" for an unposted draft).
const PostActionBar: React.FC<PostActionBarProps> = ({
  uploader,
  uploadedAt,
  blurBgUrl,
  isDraft,
  draftDisabled,
  onDeleteDraft,
  callerUserID,
  showEdit,
  onEdit,
  nominated,
  onOpenVotes,
  commentCount,
  onOpenComments,
  liked,
  likeCount,
  isLiking,
  onToggleLike
}) => (
  <div className="relative overflow-hidden flex items-center justify-between p-2">
    <div
      className="absolute inset-0 scale-110 bg-cover bg-bottom blur-md"
      style={{ backgroundImage: blurBgUrl ? `url(${blurBgUrl})` : undefined }}
    />
    <div className="absolute inset-0 bg-gradient-to-t from-white/65 from-10% via-white/50 via-30% to-transparent" />

    <div className="relative z-10 flex items-center gap-1 min-w-0">
      <img
        src={uploader?.avatarUrl || "/wedding-event-app/user-pics/default.png"}
        alt={uploader?.name ?? "profile"}
        className="h-12 -my-2 rounded-full object-cover"
      />
      <div className="min-w-0">
        <p className="text-sm font-semibold text-gray-800 truncate">{uploader?.name ?? "Guest"}</p>
        {!isDraft && uploadedAt && <p className="text-xs text-gray-500 truncate">{formatRelativeTime(uploadedAt)}</p>}
      </div>
    </div>
    <div className="relative z-10 flex items-center gap-3 shrink-0 ml-3">
      {isDraft ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDeleteDraft?.();
          }}
          disabled={draftDisabled}
          aria-label="Delete photo"
          className="disabled:opacity-50"
        >
          <Trash2 size={22} className="text-gray-600" />
        </button>
      ) : (
        <>
          {showEdit && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onEdit();
              }}
              aria-label="Edit post"
            >
              <Pencil size={20} className="text-gray-600" />
            </button>
          )}
          <button
            type="button"
            onClick={onOpenVotes}
            disabled={!callerUserID}
            className={!callerUserID ? "opacity-50" : undefined}
            aria-label="Nominate for a prize"
          >
            <SquareCheck size={24} fill={nominated ? "#19afe6" : "none"} className="text-gray-600" />
          </button>
          <button type="button" onClick={onOpenComments} aria-label="Comments">
            <div className="flex items-center gap-1">
              <MessageCircle size={22} className="text-gray-600" />
              {commentCount > 0 && <p className="text-base font-semibold text-gray-600">{commentCount}</p>}
            </div>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleLike();
            }}
            disabled={!callerUserID || isLiking}
            className={!callerUserID ? "opacity-50" : undefined}
            aria-label="Like"
          >
            <div className="flex items-center gap-1">
              <Heart
                size={24}
                fill={liked ? "#19afe6" : "none"}
                stroke={liked ? "#19afe6" : "currentColor"}
                className={liked ? "" : "text-gray-600"}
              />
              {likeCount > 0 && <p className="text-base font-semibold text-gray-600">{likeCount}</p>}
            </div>
          </button>
        </>
      )}
    </div>
  </div>
);

export default PostActionBar;
