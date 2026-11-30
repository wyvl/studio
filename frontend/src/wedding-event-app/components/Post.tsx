import { useEffect, useRef, useState } from "react";
import { Heart, MessageCircle, Pencil, Trash2, X, SquareCheck } from "lucide-react";
import { createPortal } from "react-dom";
import ExpandableTextArea from "./ExpandableTextArea";
import { postPhotoLike } from "../utils/photoLikes";
import { deletePhotoPost, PhotoPost, updatePhotoPost } from "../utils/photoPosts";
import { fetchUser, searchUsers } from "../utils/users";
import { fetchHashTagsByKeys, searchHashTags } from "../utils/hashTags";
import { Story, StoryPerson } from "../utils/stories";
import { PERSON_OPTIONS, personLabel } from "../utils/storyPersons";
import { formatRelativeTime } from "../utils/relativeTime";
import useComments from "../hooks/useComments";
import { BLUR_BACKDROP, FEED_STILL, VIDEO_STREAM, mediaUrl } from "../utils/mediaCache";
import CommentRow from "./CommentRow";
import PrizeVotePicker from "./PrizeVotePicker";
import TagTypeahead, { TagOption } from "./TagTypeahead";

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

// Autoplaying feed video: plays (muted) once at least half of it is on screen, pauses
// when it scrolls out, and offers a "Watch again" button after it ends.
const FeedVideo: React.FC<{
  mediaItemId?: string | null;
  baseUrl: string;
  processing?: boolean;
}> = ({ mediaItemId, baseUrl, processing = false }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [ended, setEnded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  // The poster still is a Google Photos image — show the shimmer placeholder
  // until it (and the video) are ready, matching the feed's photo posts.
  const [posterLoaded, setPosterLoaded] = useState(false);
  // The stream itself goes direct to Google (opaque cross-origin media can't be
  // cached usefully); the poster still is served from the media cache.
  const src = mediaUrl(mediaItemId, baseUrl, VIDEO_STREAM) ?? `${baseUrl}${VIDEO_STREAM}`;
  const poster = mediaUrl(mediaItemId, baseUrl, FEED_STILL) ?? undefined;

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      },
      { threshold: [0, 0.5, 1] }
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  const watchAgain = () => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = 0;
    setEnded(false);
    video.play().catch(() => {});
  };

  // While Google Photos is still transcoding the upload, the =dv stream 404s but
  // the still frame (=w… poster) is already available — show that with a badge
  // instead of an endless spinner. On a hard error, fall back to a message.
  if (processing || failed) {
    if (failed || !poster) {
      return (
        <div className="w-full aspect-square bg-gray-100 flex flex-col items-center justify-center gap-1 text-gray-400 text-xs px-4 text-center">
          <span>{failed ? "Video couldn't be loaded." : "Video is still processing…"}</span>
          <span>{failed ? "Try refreshing in a moment." : "It'll play here in a minute."}</span>
        </div>
      );
    }
    return (
      <div className={`relative w-full ${posterLoaded ? "" : "aspect-square"}`}>
        {!posterLoaded && <div className="absolute inset-0 shimmer" />}
        <img
          src={poster}
          alt="Video preview"
          onLoad={() => setPosterLoaded(true)}
          onError={() => setPosterLoaded(true)}
          className={`w-full h-auto select-none transition-opacity duration-300 ${
            posterLoaded ? "opacity-100" : "opacity-0"
          }`}
        />
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/30">
          <span className="rounded-full bg-white/20 px-4 py-2 text-xs font-medium text-grey-600 text-center backdrop-blur-xl">
            <p className="font-semibold">Processing video…</p>
            <p>It might take a long while…</p>
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative w-full ${loading && !posterLoaded ? "aspect-square" : ""}`}>
      {loading && !posterLoaded && <div className="absolute inset-0 shimmer" />}
      {loading && poster && (
        <img
          src={poster}
          alt="Video preview"
          onLoad={() => setPosterLoaded(true)}
          onError={() => setPosterLoaded(true)}
          className={`w-full h-auto select-none transition-opacity duration-300 ${
            posterLoaded ? "opacity-100" : "opacity-0"
          }`}
        />
      )}
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        muted
        playsInline
        controls
        preload="metadata"
        onLoadStart={() => setLoading(true)}
        onWaiting={() => setLoading(true)}
        onCanPlay={() => setLoading(false)}
        onPlaying={() => setLoading(false)}
        onPlay={() => setEnded(false)}
        onEnded={() => setEnded(true)}
        onError={() => {
          setLoading(false);
          setFailed(true);
        }}
        className={`select-none w-full h-auto ${
          loading ? "absolute inset-0 opacity-0 pointer-events-none" : "bg-gray-200"
        }`}
      />
      {loading && posterLoaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/20 pointer-events-none">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/50 border-t-white" />
        </div>
      )}
      {!loading && ended && (
        <button
          type="button"
          onClick={watchAgain}
          className="absolute pt-20 inset-0 flex flex-col items-center justify-center gap-2 bg-black/40 text-white text-sm font-medium"
        >
          Watch again
        </button>
      )}
    </div>
  );
};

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

  const [isModeratorEditing, setIsModeratorEditing] = useState(false);
  const [modLoading, setModLoading] = useState(false);
  const [modBusy, setModBusy] = useState(false);
  const [modError, setModError] = useState<string | null>(null);
  const [modMentions, setModMentions] = useState<TagOption[]>([]);
  const [modHashTags, setModHashTags] = useState<TagOption[]>([]);
  // True while a mention / hashtag field holds text not yet resolved to a chip.
  const [modMentionsUnresolved, setModMentionsUnresolved] = useState(false);
  const [modHashTagsUnresolved, setModHashTagsUnresolved] = useState(false);
  const [storyPerson, setStoryPerson] = useState<StoryPerson | "">("");

  const enterModeratorEdit = async () => {
    if (!callerUserID) return;
    setIsModeratorEditing(true);
    onModeratorEditingChange?.(true);
    setModError(null);
    setModLoading(true);
    try {
      const mentionIDs = item.mentionedUserIDs ?? [];
      const hashKeys = item.hashTags ?? [];
      const [users, hashTags] = await Promise.all([
        Promise.all(mentionIDs.map((id) => fetchUser(callerUserID, id))),
        fetchHashTagsByKeys(callerUserID, hashKeys),
      ]);
      setModMentions(
        mentionIDs.map((id, i) => ({ id, label: users[i]?.name ?? id }))
      );
      setModHashTags(
        hashKeys.map((key) => ({
          id: key,
          label: hashTags.find((h) => h.id === key)?.name ?? key,
        }))
      );
    } catch (err) {
      console.error(err);
      setModError("Couldn't load the post's tags.");
    } finally {
      setModLoading(false);
    }
  };

  const cancelModeratorEdit = () => {
    setIsModeratorEditing(false);
    onModeratorEditingChange?.(false);
    setModError(null);
    setModMentionsUnresolved(false);
    setModHashTagsUnresolved(false);
  };

  const searchModMentions = async (query: string): Promise<TagOption[]> => {
    if (!callerUserID) return [];
    const users = await searchUsers(callerUserID, query);
    return users.map((u) => ({ id: u.id, label: u.name }));
  };

  const searchModHashTags = async (query: string): Promise<TagOption[]> => {
    if (!callerUserID) return [];
    const tags = await searchHashTags(callerUserID, query);
    return tags.map((t) => ({ id: t.id, label: t.name }));
  };

  const saveModeratorEdit = async () => {
    if (!callerUserID) return;
    if (modMentionsUnresolved || modHashTagsUnresolved) {
      setModError("Finish selecting or clear the @mention / #hashtag field before saving.");
      return;
    }
    setModBusy(true);
    setModError(null);
    try {
      const updated = await updatePhotoPost({
        id: item.id,
        callerUserID,
        mentionedUserIDs: modMentions.map((m) => m.id),
        hashTags: modHashTags.map((h) => h.id),
      });
      onEdited?.(updated);
      setIsModeratorEditing(false);
      onModeratorEditingChange?.(false);
    } catch (err) {
      console.error(err);
      setModError(err instanceof Error ? err.message : "Failed to save.");
    } finally {
      setModBusy(false);
    }
  };

  const deleteModeratorPost = async () => {
    if (!callerUserID) return;
    if (!window.confirm("Delete this post? This can't be undone.")) return;
    setModBusy(true);
    setModError(null);
    try {
      await deletePhotoPost({ id: item.id, callerUserID });
      onModeratorEditingChange?.(false);
      onDeleted?.(item.id);
    } catch (err) {
      console.error(err);
      setModError(err instanceof Error ? err.message : "Failed to delete.");
      setModBusy(false);
    }
  };

  const handleAttachStory = async () => {
    if (!storyPerson || !onAttachStory) return;
    setModBusy(true);
    setModError(null);
    try {
      await onAttachStory(storyPerson);
      setStoryPerson("");
    } catch (err) {
      console.error(err);
      setModError(err instanceof Error ? err.message : "Failed to add to story.");
    } finally {
      setModBusy(false);
    }
  };

  const handleDetachStory = async (storyId: string) => {
    if (!onDetachStory) return;
    setModBusy(true);
    setModError(null);
    try {
      await onDetachStory(storyId);
    } catch (err) {
      console.error(err);
      setModError(err instanceof Error ? err.message : "Failed to remove from story.");
    } finally {
      setModBusy(false);
    }
  };

  const [isLiking, setIsLiking] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [isCommentModalOpen, setIsCommentModalOpen] = useState(false);
  const [isCommentModalVisible, setIsCommentModalVisible] = useState(false);
  const [isVoteSheetOpen, setIsVoteSheetOpen] = useState(false);
  const [isVoteSheetVisible, setIsVoteSheetVisible] = useState(false);
  // Mirrors item.nominatedByCaller but stays live while the vote sheet is open so
  // the prize icon fills/empties the instant a nomination is toggled.
  const [nominated, setNominated] = useState(!!item.nominatedByCaller);
  useEffect(() => {
    setNominated(!!item.nominatedByCaller);
  }, [item.nominatedByCaller]);
  const [previewError, setPreviewError] = useState(false);
  // The feed still hasn't decoded yet — show an animated placeholder until it has.
  const [photoReady, setPhotoReady] = useState(false);

  // The post's root element, so we can bring it back into view once the comment
  // modal is dismissed (tap outside, close, or after posting a comment).
  const postRef = useRef<HTMLDivElement>(null);
  const commentModalWasOpen = useRef(false);

  const {
    comments,
    loading: commentsLoading,
    error: commentsError,
    nextPageToken,
    loadMore,
    addComment,
    deleteComment,
    isSubmitting: isCommentSubmitting,
    deletingIds
  } = useComments(isCommentModalOpen ? item.id : null, callerUserID, onCommentCountChanged);

  const openCommentModal = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsCommentModalOpen(true);
  };

  const closeCommentModal = () => {
    setIsCommentModalVisible(false);
    setTimeout(() => setIsCommentModalOpen(false), 250);
  };

  useEffect(() => {
    if (!isCommentModalOpen) return;
    const frame = requestAnimationFrame(() => setIsCommentModalVisible(true));
    return () => cancelAnimationFrame(frame);
  }, [isCommentModalOpen]);

  const openVoteSheet = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!callerUserID) return;
    setIsVoteSheetOpen(true);
  };
  const closeVoteSheet = () => {
    setIsVoteSheetVisible(false);
    setTimeout(() => setIsVoteSheetOpen(false), 250);
  };
  useEffect(() => {
    if (!isVoteSheetOpen) return;
    const frame = requestAnimationFrame(() => setIsVoteSheetVisible(true));
    return () => cancelAnimationFrame(frame);
  }, [isVoteSheetOpen]);
  useEffect(() => {
    if (!isVoteSheetOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isVoteSheetOpen]);

  // Opened from a comment notification: surface the comments straight away.
  useEffect(() => {
    if (autoOpenComments === undefined || isEditing) return;
    setIsCommentModalOpen(true);
  }, [autoOpenComments, isEditing]);

  useEffect(() => {
    if (!isCommentModalOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isCommentModalOpen]);

  // Once the comment modal closes, scroll the post back into view so the guest
  // lands on the post they were just commenting on rather than wherever the feed
  // had drifted. Runs after the overflow cleanup above has restored scrolling.
  useEffect(() => {
    if (isCommentModalOpen) {
      commentModalWasOpen.current = true;
      return;
    }
    if (!commentModalWasOpen.current) return;
    commentModalWasOpen.current = false;
    postRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [isCommentModalOpen]);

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

  const handleSendComment = async () => {
    if (!commentText.trim() || isCommentSubmitting) return;
    try {
      await addComment(commentText.trim());
      setCommentText("");
      // Keep the comment sheet open (the guest sees their new comment) but pull
      // the post itself into view behind it.
      focusPostBehindModal();
    } catch {
      // error surfaced via commentsError; draft text is preserved
    }
  };

  const isVideo = !isEditing && !!item.baseUrl && !!item.mediaType?.startsWith("video/");
  // Non-editing photos load through the media-cache service worker (served from
  // Cache Storage on a hit, no request to Google); a draft uses its local URL.
  const photoBase = isEditing ? null : item.baseUrl;
  const imageSrc = isEditing
    ? editing?.previewUrl ?? null
    : mediaUrl(item.mediaItemId, photoBase, FEED_STILL);
  const blurBgUrl = isEditing
    ? editing?.previewUrl
    : mediaUrl(item.mediaItemId, photoBase, BLUR_BACKDROP) ?? undefined;

  return (
    <div ref={postRef} className="scroll-mt-20">
      <div
        className={`w-full ${mediaClassName}`}
        onClick={onMediaClick}
      >
        {isEditing && editing?.isVideo && imageSrc ? (
          <video
            src={imageSrc}
            controls
            playsInline
            preload="metadata"
            className="w-full h-auto select-none bg-black"
          />
        ) : isVideo && item.baseUrl ? (
          <FeedVideo
            mediaItemId={item.mediaItemId}
            baseUrl={item.baseUrl}
            processing={item.videoStatus != null && item.videoStatus !== "READY"}
          />
        ) : imageSrc && !(isEditing && previewError) ? (
          <div className={`relative w-full ${photoReady ? "" : "aspect-square"}`}>
            {!photoReady && <div className="absolute inset-0 shimmer" />}
            <img
              src={imageSrc}
              alt="Wedding moment"
              loading="lazy"
              draggable={false}
              ref={(el) => {
                if (el?.complete && el.naturalWidth > 0) setPhotoReady(true);
              }}
              onLoad={() => setPhotoReady(true)}
              onDoubleClick={handleDoubleTapLike}
              onError={isEditing ? () => setPreviewError(true) : () => setPhotoReady(true)}
              className={`w-full h-auto select-none [-webkit-user-drag:none] transition-opacity duration-300 ${
                photoReady ? "opacity-100" : "opacity-0"
              }`}
            />
          </div>
        ) : isEditing && previewError ? (
          <div className="w-full aspect-square bg-gray-100 flex flex-col items-center justify-center gap-1 text-gray-400 text-xs px-4 text-center">
            <span>Preview not supported for this format.</span>
            <span>The photo will still upload and display normally.</span>
          </div>
        ) : (
          <div className="w-full aspect-square bg-gray-100 flex items-center justify-center text-gray-300 text-xs">
            Photo unavailable
          </div>
        )}
      </div>
      <div className="relative overflow-hidden flex items-center justify-between p-2">
        <div
          className="absolute inset-0 scale-110 bg-cover bg-bottom blur-md"
          style={{ backgroundImage: blurBgUrl ? `url(${blurBgUrl})` : undefined }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-white/65 from-10% via-white/50 via-30% to-transparent" />

        <div className="relative z-10 flex items-center gap-1 min-w-0">
          <img
            src={uploadedByUser?.avatarUrl || "/wedding-event-app/user-pics/default.png"}
            alt={uploadedByUser?.name ?? "profile"}
            className="h-12 -my-2 rounded-full object-cover"
          />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-gray-800 truncate">
              {uploadedByUser?.name ?? "Hardcoded Name"}
            </p>
            {!isEditing && item.uploadedAt && (
              <p className="text-xs text-gray-500 truncate">
                {formatRelativeTime(item.uploadedAt)}
              </p>
            )}
          </div>
        </div>
        <div className="relative z-10 flex items-center gap-3 shrink-0 ml-3">
          {isEditing ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                editing?.onDelete();
              }}
              disabled={editing?.disabled}
              aria-label="Delete photo"
              className="disabled:opacity-50"
            >
              <Trash2 size={22} className="text-gray-600" />
            </button>
          ) : (
            <>
              {canEditPost && !isModeratorEditing && !moderatorEditingLocked && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    enterModeratorEdit();
                  }}
                  aria-label="Edit post"
                >
                  <Pencil size={20} className="text-gray-600" />
                </button>
              )}
              <button
                type="button"
                onClick={openVoteSheet}
                disabled={!callerUserID}
                className={!callerUserID ? "opacity-50" : undefined}
                aria-label="Nominate for a prize"
              >
                <SquareCheck
                  size={24}
                  fill={nominated ? "#19afe6" : "none"}
                  className="text-gray-600"
                />
              </button>
              <button type="button" onClick={openCommentModal} aria-label="Comments">
                <div className="flex items-center gap-1">
                  <MessageCircle size={22} className="text-gray-600" />
                  {item.commentCount > 0 && (
                    <p className="text-base font-semibold text-gray-600">{item.commentCount}</p>
                  )}
                </div>
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleLike();
                }}
                disabled={!callerUserID || isLiking}
                className={!callerUserID ? "opacity-50" : undefined}
                aria-label="Like"
              >
                <div className="flex items-center gap-1">
                  <Heart
                    size={24}
                    fill={item.likedByCallerUserID ? "#19afe6" : "none"}
                    stroke={item.likedByCallerUserID ? "#19afe6" : "currentColor"}
                    className={item.likedByCallerUserID ? "" : "text-gray-600"}
                  />
                  {item.likeCount > 0 && (
                    <p className="text-base font-semibold text-gray-600">{item.likeCount}</p>
                  )}
                </div>
              </button>
            </>
          )}
        </div>
      </div>

      {isModeratorEditing && (
        <div className="space-y-3 border-t border-gray-100 p-3">
          {modLoading ? (
            <div className="flex justify-center py-4">
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-gray-300 border-t-sky-400" />
            </div>
          ) : (
            <>
              <TagTypeahead
                prefix="@"
                suggestOnPrefix
                noun="person"
                placeholder="@ mention someone"
                selected={modMentions}
                onChange={setModMentions}
                search={searchModMentions}
                onUnresolvedChange={setModMentionsUnresolved}
                disabled={modBusy}
              />
              <TagTypeahead
                prefix="#"
                suggestOnPrefix
                noun="hashtag"
                placeholder="# add a hashtag"
                selected={modHashTags}
                onChange={setModHashTags}
                search={searchModHashTags}
                onUnresolvedChange={setModHashTagsUnresolved}
                disabled={modBusy}
              />

              {canAddStories && (
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-gray-500">Stories</p>
                  <div className="flex flex-wrap gap-1.5">
                    {attachedStories.map((s) => (
                      <span
                        key={s.id}
                        className="inline-flex items-center gap-1 rounded-full bg-sky-50 border border-sky-200 text-sky-600 text-xs px-2 py-0.5"
                      >
                        {personLabel(s.person)}
                        <button
                          type="button"
                          onClick={() => handleDetachStory(s.id)}
                          disabled={modBusy}
                          aria-label={`Remove from ${personLabel(s.person)} story`}
                          className="text-sky-400 hover:text-sky-600"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <select
                      value={storyPerson}
                      onChange={(e) => setStoryPerson(e.target.value as StoryPerson | "")}
                      disabled={modBusy}
                      className={`rounded-lg border border-gray-200 px-2 py-1 text-xs flex-auto ${storyPerson ? "text-gray-900" : "text-gray-400"}`}
                    >
                      <option value="">Add to story…</option>
                      {PERSON_OPTIONS.map((p) => (
                        <option key={p.value} value={p.value}>{p.label}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleAttachStory}
                      disabled={modBusy || !storyPerson}
                      className="rounded-full bg-sky-400 text-white text-xs px-3 py-1 disabled:opacity-50"
                    >
                      Add
                    </button>
                  </div>
                </div>
              )}

              {modError && <p className="text-xs text-red-500">{modError}</p>}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={cancelModeratorEdit}
                  disabled={modBusy}
                  className="rounded-full border border-gray-200 text-gray-500 px-4 py-1.5 text-sm"
                >
                  Cancel
                </button>
                 {canEditPost && canDeletePost && (
                <button
                  type="button"
                  onClick={deleteModeratorPost}
                  disabled={modBusy}
                  className="flex-auto rounded-full text-sm text-white bg-rose-400 py-1"
                >
                  Delete
                </button>
              )}
                <button
                  type="button"
                  onClick={saveModeratorEdit}
                  disabled={modBusy}
                  className="flex-auto rounded-full bg-sky-400 text-white py-1.5 text-sm disabled:opacity-60"
                >
                  {modBusy ? "Saving…" : "Save"}
                </button>
              </div>
            </>
          )}
        </div>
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

      {!isEditing && isVoteSheetOpen && callerUserID &&
        createPortal(
          <div
            className={`fixed inset-0 z-[9999] flex items-end justify-center transition-colors duration-[250ms] ease-out sm:items-center ${
              isVoteSheetVisible ? "bg-black/20" : "bg-transparent"
            }`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="vote-sheet-title"
            onClick={closeVoteSheet}
          >
            <div
              className={`w-full rounded-t-2xl bg-white font-['Outfit'] text-gray-600 shadow-[0_-12px_40px_rgba(87,83,78,0.22)] transition-transform duration-[250ms] ease-out sm:mb-4 sm:max-w-sm sm:rounded-2xl ${
                isVoteSheetVisible ? "translate-y-0" : "translate-y-full"
              }`}
              onClick={(event) => event.stopPropagation()}
            >
              <div className="mb-2 flex items-center justify-between gap-4 px-5 pt-5">
                <h3 id="vote-sheet-title" className="font-medium text-gray-600">
                  Nominate this photo
                </h3>
                <button type="button" onClick={closeVoteSheet} aria-label="Close">
                  <X size={22} />
                </button>
              </div>
              <div className="max-h-[55vh] overflow-y-auto px-4 pb-5">
                <PrizeVotePicker
                  photoPostId={item.id}
                  callerUserID={callerUserID}
                  onVoteChanged={onVoteChanged}
                  onNominatedChange={setNominated}
                />
              </div>
            </div>
          </div>,
          document.body
        )}

      {!isEditing && isCommentModalOpen
              && createPortal(
                  <div
                    className={`fixed inset-0 z-[9999] flex items-end justify-center transition-colors duration-[250ms] ease-out sm:items-center ${
                      isCommentModalVisible ? "bg-black/20" : "bg-transparent"
                    }`}
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="comment-modal-title"
                    onClick={closeCommentModal}
                  >
                    <div
                      className={`w-full backdrop-blur-xs rounded-t-2xl bg-white/70 font-['Outfit'] text-gray-600 shadow-[0_-12px_40px_rgba(87,83,78,0.22)] transition-transform duration-[250ms] ease-out sm:mb-4 sm:max-w-sm sm:rounded-2xl sm:pb-5 ${
                        isCommentModalVisible ? "translate-y-0" : "translate-y-full"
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
                        focusPostBehindModal();
                      }}
                    >
                      <div className="mb-4 flex items-center justify-between gap-4 pt-5 px-5">
                        <h3 id="comment-modal-title" className="font-medium text-gray-600">
                          Comment
                        </h3>
                        <button
                          type="button"
                          onClick={closeCommentModal}
                          className="rounded-full "
                          aria-label="Close comment modal"
                        >
                          <X size={22} />
                        </button>
                      </div>

                      <div className="max-h-[50vh] overflow-y-auto px-1 space-y-4">
                        {commentsError && (
                          <p className="text-xs text-red-500 text-center">{commentsError}</p>
                        )}

                        {commentsLoading ? (
                          <div className="flex justify-center py-6">
                            <div className="h-5 w-5 animate-spin rounded-full border-2 border-gray-300 border-t-sky-400" />
                          </div>
                        ) : comments.length === 0 ? (
                          <p className="text-center text-sm text-gray-400 py-6">
                            No comments yet. Be the first to comment!
                          </p>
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
                          <button
                            type="button"
                            onClick={loadMore}
                            className="block mx-auto text-sm text-sky-500 font-medium pb-2"
                          >
                            Load more comments
                          </button>
                        )}
                      </div>

                      <div className="mt-4 bg-white pl-4 pr-2 py-2 ">
                        <ExpandableTextArea
                          value={commentText}
                          onChange={(v) => setCommentText(v)}
                          placeholder={callerUserID ? "Leave a comment..." : "Sign in to leave a comment"}
                          disabled={isCommentSubmitting || !callerUserID}
                        />
                        {
                          (commentText && callerUserID) && (
                          <button
                            type="button"
                            onClick={handleSendComment}
                            disabled={isCommentSubmitting}
                            className="w-full mt-3 rounded-full bg-sky-400 hover:bg-sky-500 text-white py-2 text-sm font-medium disabled:opacity-60"
                          >
                            {isCommentSubmitting ? "Posting..." : "Send comment"}
                          </button>
                          )
                        }
                      </div>
                    </div>
                  </div>,
                  document.body
                )
              }
    </div>
  );
};

export default Post;
