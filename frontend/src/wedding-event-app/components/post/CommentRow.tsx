import { Trash2 } from "lucide-react";
import { Comment } from "../../utils/photoComments";
import { formatRelativeTime } from "../../utils/relativeTime";

interface CommentRowProps {
  comment: Comment;
  isOwnComment: boolean;
  onDelete: () => Promise<void>;
  isDeleting: boolean;
}

const CommentRow: React.FC<CommentRowProps> = ({ comment, isOwnComment, onDelete, isDeleting }) => {
  const handleDelete = async () => {
    if (!window.confirm("Are you sure you want to delete this comment? This can't be undone.")) {
      return;
    }
    try {
      await onDelete();
    } catch {
      // error handling is surfaced by the parent
    }
  };

  return (
    <div className="px-1 relative z-10 flex items-start gap-px min-w-0">
      <img
        src={comment.author.avatarUrl || "/wedding-event-app/user-pics/default.png"}
        alt={comment.author.name}
        className="h-10 rounded-full object-cover"
      />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-gray-800 truncate">
          {comment.author.name}
        </p>
        <p className="text-sm text-gray-800">{comment.text}</p>
        <p className="text-xs text-gray-400 mt-0.5">{formatRelativeTime(comment.createdAt)}</p>
      </div>

      {isOwnComment && (
        <button
          type="button"
          onClick={handleDelete}
          disabled={isDeleting}
          aria-label="Delete comment"
          className="shrink-0 text-gray-400 hover:text-gray-600 disabled:opacity-60"
        >
          <Trash2 size={16} />
        </button>
      )}
    </div>
  );
};

export default CommentRow;
