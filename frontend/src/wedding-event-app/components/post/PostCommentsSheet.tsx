import { X } from "lucide-react";
import { createPortal } from "react-dom";
import useComments from "../../hooks/useComments";
import ExpandableTextArea from "../common/ExpandableTextArea";
import CommentRow from "./CommentRow";

interface PostCommentsSheetProps {
  photoPostId: string;
  callerUserID?: string;
  isVisible: boolean;
  onClose: () => void;
  onCommentCountChanged?: (photoPostId: string, commentCount: number) => void;
  // The draft lives in the post so it survives closing and reopening the sheet.
  commentText: string;
  onCommentTextChange: (text: string) => void;
  // Pulls the post into view behind the (still open) sheet.
  onFocusPost: () => void;
}

// The comments bottom sheet. Mounted only while open, so comments load on open.
const PostCommentsSheet: React.FC<PostCommentsSheetProps> = ({
  photoPostId,
  callerUserID,
  isVisible,
  onClose,
  onCommentCountChanged,
  commentText,
  onCommentTextChange,
  onFocusPost
}) => {
  const {
    comments,
    loading,
    error,
    nextPageToken,
    loadMore,
    addComment,
    deleteComment,
    isSubmitting,
    deletingIds
  } = useComments(photoPostId, callerUserID, onCommentCountChanged);

  const handleSend = async () => {
    if (!commentText.trim() || isSubmitting) return;
    try {
      await addComment(commentText.trim());
      onCommentTextChange("");
      // Keep the comment sheet open (the guest sees their new comment) but pull
      // the post itself into view behind it.
      onFocusPost();
    } catch {
      // error surfaced via `error`; draft text is preserved
    }
  };

  return createPortal(
    <div
      className={`fixed inset-0 z-[9999] flex items-end justify-center transition-colors duration-[250ms] ease-out sm:items-center ${
        isVisible ? "bg-black/20" : "bg-transparent"
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="comment-modal-title"
      onClick={onClose}
    >
      <div
        className={`w-full backdrop-blur-xs rounded-t-2xl bg-white/70 font-['Outfit'] text-gray-600 shadow-[0_-12px_40px_rgba(87,83,78,0.22)] transition-transform duration-[250ms] ease-out sm:mb-4 sm:max-w-sm sm:rounded-2xl sm:pb-5 ${
          isVisible ? "translate-y-0" : "translate-y-full"
        }`}
        onClick={(event) => {
          event.stopPropagation();
          // Skip for taps on interactive controls (the comment input,
          // send/delete/close buttons): those already have their own
          // handlers, and for the input specifically, toggling the body
          // scroll lock while the keyboard is opening fights the
          // browser's own focus-scroll and can leave the sheet
          // mispositioned.
          const target = event.target as HTMLElement;
          if (target.closest("textarea, input, button")) return;
          onFocusPost();
        }}
      >
        <div className="mb-4 flex items-center justify-between gap-4 pt-5 px-5">
          <h3 id="comment-modal-title" className="font-medium text-gray-600">
            Comment
          </h3>
          <button type="button" onClick={onClose} className="rounded-full " aria-label="Close comment modal">
            <X size={22} />
          </button>
        </div>

        <div className="max-h-[50vh] overflow-y-auto px-1 space-y-4">
          {error && <p className="text-xs text-red-500 text-center">{error}</p>}

          {loading ? (
            <div className="flex justify-center py-6">
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-gray-300 border-t-sky-400" />
            </div>
          ) : comments.length === 0 ? (
            <p className="text-center text-sm text-gray-400 py-6">No comments yet. Be the first to comment!</p>
          ) : (
            comments.map((comment) => (
              <CommentRow
                key={comment.id}
                comment={comment}
                isOwnComment={Boolean(callerUserID) && comment.author.id === callerUserID}
                onDelete={() => deleteComment(comment.id)}
                isDeleting={deletingIds.has(comment.id)}
              />
            ))
          )}

          {nextPageToken && (
            <button type="button" onClick={loadMore} className="block mx-auto text-sm text-sky-500 font-medium pb-2">
              Load more comments
            </button>
          )}
        </div>

        <div className="mt-4 bg-white pl-4 pr-2 py-2 ">
          <ExpandableTextArea
            value={commentText}
            onChange={onCommentTextChange}
            placeholder={callerUserID ? "Leave a comment..." : "Sign in to leave a comment"}
            disabled={isSubmitting || !callerUserID}
          />
          {commentText && callerUserID && (
            <button
              type="button"
              onClick={handleSend}
              disabled={isSubmitting}
              className="w-full mt-3 rounded-full bg-sky-400 hover:bg-sky-500 text-white py-2 text-sm font-medium disabled:opacity-60"
            >
              {isSubmitting ? "Posting..." : "Send comment"}
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};

export default PostCommentsSheet;
