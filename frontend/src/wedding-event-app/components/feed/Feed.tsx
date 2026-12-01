import { useState } from "react";
import { ResolvedPhotoPost } from "../../hooks/usePhotoPosts";
import LoadingState from "../../../shared/wedding/components/LoadingState";
import { PhotoPost } from "../../utils/photoPosts";
import { Story, StoryPerson } from "../../utils/stories";
import Post from "../post/Post";
import LoadMoreSentinel from "../common/LoadMoreSentinel";

interface FeedProps {
  photoPosts: ResolvedPhotoPost[];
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
  // Post to auto-open the comment modal for (set when a comment notification was
  // tapped), plus a nonce bumped on each such tap so repeats re-trigger.
  commentFocusPostId?: string;
  commentFocusNonce?: number;
}

const Feed: React.FC<FeedProps> = ({
  photoPosts,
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
  commentFocusPostId,
  commentFocusNonce,
}) => {
  // Only one post may be in moderator edit mode at a time.
  const [editingPostId, setEditingPostId] = useState<string | null>(null);

  // The feed renders as soon as the post list is in; each Post shows an animated
  // placeholder for its photo until that photo has decoded.
  if (loading) {
    return <div className="p-24 text-center"><LoadingState isColored/></div>;
  }

  if (error) {
    return <div className="p-4 text-center text-red-500">Error: {error}</div>;
  }

  if (photoPosts.length === 0) {
    return <div className="p-24 text-center text-gray-500">No photos posted yet.</div>;
  }

  return (
    <div className="w-full pt-2">
      {photoPosts.map((post) => (
        <Post
          key={post.id}
          item={{ ...post, nominatedByCaller: nominatedPostIds?.has(post.id) }}
          uploadedByUser={post.uploadedByUser}
          onVoteChanged={onVoteChanged}
          callerUserID={callerUserID}
          callerPermissions={callerPermissions}
          attachedStories={storiesByPostId?.[post.id] ?? []}
          onLikeToggled={onLikeToggled}
          onCommentCountChanged={onCommentCountChanged}
          onEdited={onEdited}
          onDeleted={onDeleted}
          onAttachStory={onAttachStory ? (person) => onAttachStory(post.id, person) : undefined}
          onDetachStory={onDetachStory}
          moderatorEditingLocked={editingPostId !== null && editingPostId !== post.id}
          onModeratorEditingChange={(editing) =>
            setEditingPostId(editing ? post.id : null)
          }
          autoOpenComments={
            commentFocusPostId === post.id ? commentFocusNonce ?? 0 : undefined
          }
        />
      ))}
      <LoadMoreSentinel
        hasMore={hasMore}
        loadingMore={loadingMore}
        error={loadMoreError}
        onLoadMore={onLoadMore}
      />
    </div>
  );
};

export default Feed;
