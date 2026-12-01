import { useEffect, useRef, useState } from "react";
import { postPhotoLike } from "../../utils/photoLikes";
import { PhotoPost } from "../../utils/photoPosts";
import { Story, StoryPerson } from "../../utils/stories";
import { BLUR_BACKDROP, mediaUrl } from "../../utils/mediaCache";
import useBottomSheet from "../../hooks/useBottomSheet";
import usePostModeration from "../../hooks/usePostModeration";
import TagTypeahead, { TagOption } from "../common/TagTypeahead";
import PostActionBar from "./PostActionBar";
import PostCommentsSheet from "./PostCommentsSheet";
import PostMedia from "./PostMedia";
import PostModeratorPanel from "./PostModeratorPanel";
import PostVoteSheet from "./PostVoteSheet";

interface PostItem {
  id: string;
  mediaItemId?: string | null;
  baseUrl: string | null;
  likeCount: number;
  likedByCallerUserID: boolean;
  commentCount: number;
  mentionedUserIDs?: string[];
  hashTags?: string[];
  uploadedAt?: string | null;
  mediaType?: string | null;
  videoStatus?: string | null;
  // True when the caller has nominated this post for at least one prize.
  nominatedByCaller?: boolean;
}

interface PostUploader {
  name: string;
  avatarUrl: string | null;
}

// Supplied only when the post is rendered as an unposted draft (isEditing). Lets the
// uploader tag @mentions / #hashtags and drop the photo before it is posted.
interface PostEditing {
  previewUrl: string;
  isVideo?: boolean;
  mentions: TagOption[];
  hashTags: TagOption[];
  onMentionsChange: (next: TagOption[]) => void;
  onHashTagsChange: (next: TagOption[]) => void;
  searchMentions: (query: string) => Promise<TagOption[]>;
  searchHashTags: (query: string) => Promise<TagOption[]>;
  // Fired when the @mention / #hashtag field holds text not yet resolved to a chip.
  onMentionsUnresolvedChange?: (unresolved: boolean) => void;
  onHashTagsUnresolvedChange?: (unresolved: boolean) => void;
  onDelete: () => void;
  disabled?: boolean;
}

interface PostProps {
  item: PostItem;
  uploadedByUser?: PostUploader;
  callerUserID?: string;
  callerPermissions?: string[];
  onLikeToggled?: (photoPostId: string, likeCount: number, liked: boolean) => void;
  onCommentCountChanged?: (photoPostId: string, commentCount: number) => void;
  onEdited?: (post: PhotoPost) => void;
  onDeleted?: (photoPostId: string) => void;
  onVoteChanged?: () => void;
  attachedStories?: Story[];
  onAttachStory?: (person: StoryPerson) => Promise<void>;
  onDetachStory?: (storyId: string) => Promise<void>;
  isEditing?: boolean;
  editing?: PostEditing;
  /* True when another post in the feed is currently being edited by a moderator. */
  moderatorEditingLocked?: boolean;
  /* Notifies the feed when this post enters/leaves moderator edit mode. */
  onModeratorEditingChange?: (editing: boolean) => void;
  // Bumped each time the user opens this post from a comment notification.
  // When set (and on every change), the comment modal auto-opens so the guest sees
  // the comment that was notified about.
  autoOpenComments?: number;
  // Extra classes for the media wrapper only (e.g. rounded top corners to match an
  // outer card). Kept off the whole post so it doesn't clip the mention/hashtag
  // dropdowns rendered further down in the editing section.
  mediaClassName?: string;
  // When set, clicking the media (photo/video area) invokes this. Used by the
  // prize section to collapse an enlarged nominee back to a thumbnail.
  onMediaClick?: () => void;
}

const Post: React.FC<PostProps> = ({
  item,
  uploadedByUser,
  callerUserID,
  callerPermissions = [],
  onLikeToggled,
  onCommentCountChanged,
  onEdited,
  onDeleted,
  onVoteChanged,
  attachedStories = [],
  onAttachStory,
  onDetachStory,
  isEditing = false,
  editing,
  moderatorEditingLocked = false,
  onModeratorEditingChange,
  autoOpenComments,
  mediaClassName = "",
  onMediaClick
}) => {
  const canEditPost = callerPermissions.includes("canEditPost");
  const canDeletePost = callerPermissions.includes("canDeletePost");
  const canAddStories = callerPermissions.includes("canAddStories");

  const moderation = usePostModeration(item, {
    callerUserID,
    onEdited,
    onDeleted,
    onModeratorEditingChange,
    onAttachStory,
    onDetachStory
  });

  const [isLiking, setIsLiking] = useState(false);
  const [commentText, setCommentText] = useState("");
  const comments = useBottomSheet();
  const votes = useBottomSheet();
  const { open: openComments } = comments;
  // Mirrors item.nominatedByCaller but stays live while the vote sheet is open so
  // the prize icon fills/empties the instant a nomination is toggled.
  const [nominated, setNominated] = useState(!!item.nominatedByCaller);
  useEffect(() => {
    setNominated(!!item.nominatedByCaller);
  }, [item.nominatedByCaller]);

  // The post's root element, so we can bring it back into view once the comment
  // modal is dismissed (tap outside, close, or after posting a comment).
  const postRef = useRef<HTMLDivElement>(null);
  const commentModalWasOpen = useRef(false);

  const openCommentModal = (e: React.MouseEvent) => {
    e.stopPropagation();
    comments.open();
  };

  const openVoteSheet = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!callerUserID) return;
    votes.open();
  };

  // Opened from a comment notification: surface the comments straight away.
  useEffect(() => {
    if (autoOpenComments === undefined || isEditing) return;
    openComments();
  }, [autoOpenComments, isEditing, openComments]);

  // Once the comment modal closes, scroll the post back into view so the guest
  // lands on the post they were just commenting on rather than wherever the feed
  // had drifted. Runs after useBottomSheet's overflow cleanup has restored scrolling.
  useEffect(() => {
    if (comments.isOpen) {
      commentModalWasOpen.current = true;
      return;
    }
    if (!commentModalWasOpen.current) return;
    commentModalWasOpen.current = false;
    postRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [comments.isOpen]);

  // Reposition the page so the post sits at the top of the viewport — behind the
  // comment sheet, which stays open. Used right after a comment is posted so the
  // partially-visible backdrop shows this post. The open modal locks body scroll,
  // so lift the lock just long enough to jump, then restore it.
  const focusPostBehindModal = () => {
    const el = postRef.current;
    if (!el) return;
    const wasLocked = document.body.style.overflow === "hidden";
    if (wasLocked) document.body.style.overflow = "";
    el.scrollIntoView({ behavior: "auto", block: "start" });
    if (wasLocked) {
      requestAnimationFrame(() => {
        document.body.style.overflow = "hidden";
      });
    }
  };

  const toggleLike = async () => {
    if (!callerUserID || isLiking) return;

    const previousLikeCount = item.likeCount;
    const previousLiked = item.likedByCallerUserID;
    const optimisticLiked = !previousLiked;
    const optimisticLikeCount = previousLikeCount + (optimisticLiked ? 1 : -1);

    setIsLiking(true);
    onLikeToggled?.(item.id, optimisticLikeCount, optimisticLiked);
    try {
      const result = await postPhotoLike({ photoPostId: item.id, userID: callerUserID });
      onLikeToggled?.(item.id, result.likeCount, result.liked);
    } catch (err) {
      console.error(err);
      onLikeToggled?.(item.id, previousLikeCount, previousLiked);
    } finally {
      setIsLiking(false);
    }
  };

  const handleDoubleTapLike = () => {
    if (isEditing) return;
    if (item.likedByCallerUserID) return;
    toggleLike();
  };

  const blurBgUrl = isEditing
    ? editing?.previewUrl
    : mediaUrl(item.mediaItemId, item.baseUrl, BLUR_BACKDROP) ?? undefined;

  return (
    <div ref={postRef} className="scroll-mt-20">
      <div className={`w-full ${mediaClassName}`} onClick={onMediaClick}>
        <PostMedia
          mediaItemId={item.mediaItemId}
          baseUrl={isEditing ? null : item.baseUrl}
          mediaType={item.mediaType}
          videoStatus={item.videoStatus}
          draft={isEditing ? { previewUrl: editing?.previewUrl ?? "", isVideo: editing?.isVideo } : undefined}
          onDoubleClick={handleDoubleTapLike}
        />
      </div>
      <PostActionBar
        uploader={uploadedByUser}
        uploadedAt={item.uploadedAt}
        blurBgUrl={blurBgUrl}
        isDraft={isEditing}
        draftDisabled={editing?.disabled}
        onDeleteDraft={editing?.onDelete}
        callerUserID={callerUserID}
        showEdit={canEditPost && !moderation.isEditing && !moderatorEditingLocked}
        onEdit={moderation.enter}
        nominated={nominated}
        onOpenVotes={openVoteSheet}
        commentCount={item.commentCount}
        onOpenComments={openCommentModal}
        liked={item.likedByCallerUserID}
        likeCount={item.likeCount}
        isLiking={isLiking}
        onToggleLike={toggleLike}
      />

      {moderation.isEditing && (
        <PostModeratorPanel
          moderation={moderation}
          attachedStories={attachedStories}
          canAddStories={canAddStories}
          canDelete={canEditPost && canDeletePost}
        />
      )}

      {isEditing && editing && (
        <div className="space-y-2 border-t border-gray-100 p-3">
          <TagTypeahead
            prefix="@"
            suggestOnPrefix
            noun="person"
            placeholder="@ mention someone"
            selected={editing.mentions}
            onChange={editing.onMentionsChange}
            search={editing.searchMentions}
            onUnresolvedChange={editing.onMentionsUnresolvedChange}
            disabled={editing.disabled}
          />
          <TagTypeahead
            prefix="#"
            suggestOnPrefix
            noun="hashtag"
            placeholder="# add a hashtag"
            selected={editing.hashTags}
            onChange={editing.onHashTagsChange}
            search={editing.searchHashTags}
            onUnresolvedChange={editing.onHashTagsUnresolvedChange}
            disabled={editing.disabled}
          />
        </div>
      )}

      {!isEditing && votes.isOpen && callerUserID && (
        <PostVoteSheet
          photoPostId={item.id}
          callerUserID={callerUserID}
          isVisible={votes.isVisible}
          onClose={votes.close}
          onVoteChanged={onVoteChanged}
          onNominatedChange={setNominated}
        />
      )}

      {!isEditing && comments.isOpen && (
        <PostCommentsSheet
          photoPostId={item.id}
          callerUserID={callerUserID}
          isVisible={comments.isVisible}
          onClose={comments.close}
          onCommentCountChanged={onCommentCountChanged}
          commentText={commentText}
          onCommentTextChange={setCommentText}
          onFocusPost={focusPostBehindModal}
        />
      )}
    </div>
  );
};

export default Post;
