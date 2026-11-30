import { useCallback, useEffect, useState } from "react";
import { Comment, deleteComment as deleteCommentRequest, fetchComments, postComment } from "../utils/photoComments";

const PAGE_SIZE = 30;

export default function useComments(
  photoPostId: string | null,
  callerUserID?: string,
  onCommentCountChanged?: (photoPostId: string, commentCount: number) => void
) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(Boolean(photoPostId));
  const [error, setError] = useState<string | null>(null);
  const [nextPageToken, setNextPageToken] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingIds, setDeletingIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!photoPostId) {
      setComments([]);
      setNextPageToken(null);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    fetchComments({ photoPostId, limit: PAGE_SIZE })
      .then((result) => {
        setComments(result.comments);
        setNextPageToken(result.nextPageToken);
      })
      .catch((err: unknown) => {
        console.error(err);
        setError(err instanceof Error ? err.message : "Error loading comments");
      })
      .finally(() => setLoading(false));
  }, [photoPostId]);

  const loadMore = useCallback(async () => {
    if (!photoPostId || !nextPageToken) return;
    try {
      const result = await fetchComments({ photoPostId, limit: PAGE_SIZE, pageToken: nextPageToken });
      setComments((prev) => [...prev, ...result.comments]);
      setNextPageToken(result.nextPageToken);
    } catch (err: unknown) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Error loading comments");
    }
  }, [photoPostId, nextPageToken]);

  const addComment = useCallback(async (text: string) => {
    if (!photoPostId || !callerUserID) return;
    setIsSubmitting(true);
    setError(null);
    try {
      const result = await postComment({ callerUserID, photoPostId, text });
      setComments((prev) => [...prev, result]);
      onCommentCountChanged?.(photoPostId, result.commentCount);
    } catch (err: unknown) {
      console.error(err);
      setError("Couldn't post your comment. Try again.");
      throw err;
    } finally {
      setIsSubmitting(false);
    }
  }, [photoPostId, callerUserID, onCommentCountChanged]);

  const removeComment = useCallback(async (id: string) => {
    if (!photoPostId || !callerUserID) return;
    const removed = comments.find((c) => c.id === id);
    setDeletingIds((prev) => new Set(prev).add(id));
    setComments((prev) => prev.filter((c) => c.id !== id));
    try {
      const result = await deleteCommentRequest({ id, callerUserID });
      onCommentCountChanged?.(photoPostId, result.commentCount);
    } catch (err: unknown) {
      console.error(err);
      if (removed) {
        setComments((prev) => [...prev, removed].sort((a, b) => (a.createdAt ?? "").localeCompare(b.createdAt ?? "")));
      }
      setError("Couldn't delete comment. Try again.");
      throw err;
    } finally {
      setDeletingIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  }, [photoPostId, callerUserID, comments, onCommentCountChanged]);

  return {
    comments,
    loading,
    error,
    nextPageToken,
    loadMore,
    addComment,
    deleteComment: removeComment,
    isSubmitting,
    deletingIds
  };
}
