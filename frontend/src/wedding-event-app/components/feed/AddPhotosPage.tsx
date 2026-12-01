import { useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import { uploadPhotoBytes } from "../../utils/photoTokenManager";
import { postPhotoPosts } from "../../utils/photoPosts";
import { attachPhotoPostToStory, StoryPerson } from "../../utils/stories";
import { PERSON_OPTIONS } from "../../utils/storyPersons";
import { searchUsers } from "../../utils/users";
import { searchHashTags } from "../../utils/hashTags";
import useCurrentUser from "../../hooks/useCurrentUser";
import useStories from "../../hooks/useStories";
import UserIDLoginForm from "../common/UserIDLoginForm";
import { TagOption } from "../common/TagTypeahead";
import Post from "../post/Post";
import { DEMO_LOCAL_UPLOAD_NOTE } from "../../../shared/wedding/demo/config";
import { checkDemoUpload } from "../../../shared/wedding/demo/uploadRules";

interface PendingPhoto {
  localId: string;
  file: File;
  previewUrl: string;
  isVideo: boolean;
  mentions: TagOption[];
  hashTags: TagOption[];
  // True while the mention / hashtag field has text the user hasn't resolved to a chip.
  mentionsUnresolved: boolean;
  hashTagsUnresolved: boolean;
  addToStory: boolean;
  storyPerson: StoryPerson | "";
}

interface AddPhotosPageProps {
  onPosted: () => void;
  /** True while a background upload started here is still running. */
  backgroundUploading?: boolean;
  onBackgroundUploadingChange?: (uploading: boolean) => void;
  onBackgroundComplete?: () => void;
}

const AddPhotosPage: React.FC<AddPhotosPageProps> = ({
  onPosted,
  backgroundUploading = false,
  onBackgroundUploadingChange,
  onBackgroundComplete
}) => {
  const { user, login, hasPermission } = useCurrentUser();
  const canAddStories = hasPermission("canAddStories");
  const { refetch: refetchStories } = useStories();
  const [pending, setPending] = useState<PendingPhoto[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  // Set once the user detaches an in-progress upload to run in the background.
  const detachedRef = useRef(false);

  const hasVideo = pending.some((p) => p.isVideo);

  if (!user) {
    return (
      <UserIDLoginForm
        title="Add Photos"
        label="Sign in with your user id to tag and post photos."
        onSuccess={login}
      />
    );
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    // Demo upload limits: reject per file at pick time, keep the accepted ones.
    const rejections: string[] = [];
    const picked = Array.from(files).filter((file) => {
      const message = checkDemoUpload(file);
      if (message) rejections.push(message);
      return !message;
    });
    setError(rejections.length > 0 ? rejections.join("\n") : null);

    const additions: PendingPhoto[] = picked.map((file) => ({
      localId: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      file,
      previewUrl: URL.createObjectURL(file),
      isVideo: file.type.startsWith("video/") || /\.(mov|mp4|m4v|3gp|3gpp|webm|mkv|avi)$/i.test(file.name),
      mentions: [],
      hashTags: [],
      mentionsUnresolved: false,
      hashTagsUnresolved: false,
      addToStory: false,
      storyPerson: ""
    }));

    setPending((prev) => [...prev, ...additions]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removePending = (localId: string) => {
    setPending((prev) => {
      const target = prev.find((p) => p.localId === localId);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((p) => p.localId !== localId);
    });
  };

  const updatePending = (
    localId: string,
    patch: Partial<
      Pick<
        PendingPhoto,
        | "mentions"
        | "hashTags"
        | "mentionsUnresolved"
        | "hashTagsUnresolved"
        | "addToStory"
        | "storyPerson"
      >
    >
  ) => {
    setPending((prev) => prev.map((p) => (p.localId === localId ? { ...p, ...patch } : p)));
  };

  const searchMentionOptions = async (query: string): Promise<TagOption[]> => {
    const users = await searchUsers(user.id, query);
    return users.map((u) => ({ id: u.id, label: u.name }));
  };

  const searchHashTagOptions = async (query: string): Promise<TagOption[]> => {
    const tags = await searchHashTags(user.id, query);
    return tags.map((t) => ({ id: t.id, label: t.name }));
  };

  const validatePending = (): boolean => {
    if (pending.some((p) => p.mentionsUnresolved || p.hashTagsUnresolved)) {
      setError("Finish selecting or clear the @mention / #hashtag field before posting.");
      return false;
    }
    if (pending.some((p) => p.addToStory && !p.storyPerson)) {
      setError("Choose a story to add this photo to.");
      return false;
    }
    return true;
  };

  // Upload the raw bytes one file at a time (never in parallel), then create every
  // post in a single request so the backend does one Google Photos batchCreate for
  // the whole set - this is what keeps simultaneous guests from tripping the shared
  // "concurrent write request" quota. The backend gives the first entry the newest
  // `uploadedAt`, so sending them in selection order makes the feed (uploadedAt-desc)
  // show them 1, 2, 3 - matching the preview order.
  const uploadPending = async (
    items: PendingPhoto[],
    onProgress?: (done: number) => void
  ): Promise<{ attachFailed: boolean; failedCount: number }> => {
    const uploaded: { photo: PendingPhoto; uploadToken: string }[] = [];
    for (let i = 0; i < items.length; i++) {
      const photo = items[i];
      const uploadToken = await uploadPhotoBytes(photo.file);
      uploaded.push({ photo, uploadToken });
      onProgress?.(i + 1);
    }

    const { photoPosts, failedCount } = await postPhotoPosts({
      callerUserID: user.id,
      uploadedByUserID: user.id,
      posts: uploaded.map(({ photo, uploadToken }) => ({
        uploadToken,
        mentionedUserIDs: photo.mentions.map((m) => m.id),
        hashTags: photo.hashTags.map((h) => h.id)
      }))
    });

    let attachFailed = false;
    for (let i = 0; i < uploaded.length; i++) {
      const { photo } = uploaded[i];
      const post = photoPosts[i];
      if (post && photo.addToStory && photo.storyPerson) {
        try {
          await attachPhotoPostToStory({
            callerUserID: user.id,
            photoPostId: post.id,
            person: photo.storyPerson
          });
        } catch (attachErr) {
          console.error(attachErr);
          attachFailed = true;
        }
      }
    }

    items.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    return { attachFailed, failedCount };
  };

  const handlePost = async () => {
    if (pending.length === 0 || !validatePending()) return;

    detachedRef.current = false;
    const items = pending;
    setIsSubmitting(true);
    setError(null);
    setProgress({ current: 0, total: items.length });

    try {
      const { attachFailed, failedCount } = await uploadPending(items, (done) =>
        setProgress({ current: done, total: items.length })
      );
      refetchStories();

      if (detachedRef.current) {
        // The user chose "continue in background" — this screen is already gone.
        onBackgroundComplete?.();
      } else {
        setPending([]);
        if (failedCount > 0) {
          setError(
            `${failedCount} photo${failedCount > 1 ? "s" : ""} couldn't be saved — Google Photos was busy. Please try posting ${failedCount > 1 ? "them" : "it"} again.`
          );
        } else if (attachFailed) {
          setError("Photo posted, but couldn't be added to the story.");
        }
        onPosted();
      }
    } catch (err: unknown) {
      console.error(err);
      if (!detachedRef.current) {
        setError(err instanceof Error ? err.message : "Failed to post photos.");
      }
    } finally {
      if (detachedRef.current) {
        onBackgroundUploadingChange?.(false);
      } else {
        setIsSubmitting(false);
        setProgress(null);
      }
    }
  };

  // Detach the in-progress upload: leave the screen now, let the request finish
  // on its own. Offered while a video is uploading, since that can take a while.
  const continueInBackground = () => {
    detachedRef.current = true;
    setPending([]);
    onPosted(); // leave this screen before flagging, so we don't prompt ourselves
    onBackgroundUploadingChange?.(true);
  };

  return (
    <div className="pb-24">
      <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">{DEMO_LOCAL_UPLOAD_NOTE}</p>
      {backgroundUploading && (
        <p className="mb-3 rounded-lg bg-sky-50 px-3 py-2 text-xs text-sky-600">
          A video is still uploading in the background. You can keep browsing — just keep the app open.
        </p>
      )}

      <input
        type="file"
        multiple
        accept="image/*,video/*"
        onChange={handleFileSelect}
        ref={fileInputRef}
        disabled={isSubmitting}
        className="hidden"
        id="add-photos-input"
      />

      {pending.length === 0 ? (
        <label
          htmlFor="add-photos-input"
          className="flex flex-col items-center justify-center gap-2 w-full min-h-[75vh] rounded-xl border-2 border-dashed border-gray-300 text-gray-400 cursor-pointer"
        >
          <ImagePlus size={34} strokeWidth={1.5} />
          <span className="text-sm">Tap to select photos</span>
        </label>
      ) : (
        <div className="space-y-4">
          {pending.map((photo) => (
            <div key={photo.localId} className="rounded-xl border border-gray-200">
              <Post
                isEditing
                mediaClassName="overflow-hidden rounded-t-xl"
                item={{
                  id: photo.localId,
                  baseUrl: null,
                  likeCount: 0,
                  likedByCallerUserID: false,
                  commentCount: 0
                }}
                uploadedByUser={{ name: user.name, avatarUrl: user.avatarUrl }}
                editing={{
                  previewUrl: photo.previewUrl,
                  isVideo: photo.isVideo,
                  mentions: photo.mentions,
                  hashTags: photo.hashTags,
                  onMentionsChange: (next) => updatePending(photo.localId, { mentions: next }),
                  onHashTagsChange: (next) => updatePending(photo.localId, { hashTags: next }),
                  onMentionsUnresolvedChange: (unresolved) =>
                    updatePending(photo.localId, { mentionsUnresolved: unresolved }),
                  onHashTagsUnresolvedChange: (unresolved) =>
                    updatePending(photo.localId, { hashTagsUnresolved: unresolved }),
                  searchMentions: searchMentionOptions,
                  searchHashTags: searchHashTagOptions,
                  onDelete: () => removePending(photo.localId),
                  disabled: isSubmitting
                }}
              />
              {canAddStories && (
                <div className="border-t border-gray-100 p-3 space-y-2">
                  <label className="flex items-center gap-2 text-xs text-gray-600">
                    <input
                      type="checkbox"
                      checked={photo.addToStory}
                      disabled={isSubmitting}
                      onChange={(e) => updatePending(photo.localId, { addToStory: e.target.checked })}
                    />
                    Add it to story as well
                  </label>
                  {photo.addToStory && (
                    <select
                      value={photo.storyPerson}
                      disabled={isSubmitting}
                      onChange={(e) =>
                        updatePending(photo.localId, { storyPerson: e.target.value as StoryPerson | "" })
                      }
                      className="w-full text-gray-600 rounded-lg border border-gray-200 px-2 py-1 text-xs"
                    >
                      <option value="">Choose a story…</option>
                      {PERSON_OPTIONS.map((p) => (
                        <option key={p.value} value={p.value}>{p.label}</option>
                      ))}
                    </select>
                  )}
                </div>
              )}
            </div>
          ))}

          <label
            htmlFor="add-photos-input"
            className={`flex items-center justify-center gap-2 w-full h-16 rounded-xl border-2 border-dashed text-sm cursor-pointer ${
              isSubmitting ? "border-gray-200 text-gray-300" : "border-gray-300 text-gray-400"
            }`}
          >
            <ImagePlus size={18} strokeWidth={1.5} />
            Add more photos
          </label>
        </div>
      )}

      {error && <p className="mt-3 text-xs text-red-500 whitespace-pre-line">{error}</p>}

      {pending.length > 0 && (
        <div className="fixed bottom-0 inset-x-0 z-50 border-t border-gray-100 bg-white p-4 sm:left-auto sm:right-0 sm:w-[420px]">
          {progress && (
            <p className="mb-2 text-xs text-center text-sky-600">
              {progress.current < progress.total
                ? `Uploading ${progress.current} of ${progress.total}...`
                : "Saving photos..."}
            </p>
          )}
          <button
            type="button"
            onClick={handlePost}
            disabled={isSubmitting}
            className="w-full rounded-full bg-sky-400 hover:bg-sky-500 text-white py-2.5 text-sm font-medium disabled:opacity-60"
          >
            {isSubmitting
              ? "Posting..."
              : `Post ${pending.length} photo${pending.length > 1 ? "s" : ""}`}
          </button>
          {isSubmitting && hasVideo && (
            <button
              type="button"
              onClick={continueInBackground}
              className="mt-2 w-full rounded-full border border-sky-400 text-sky-500 py-2.5 text-sm font-medium"
            >
              Continue in background
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default AddPhotosPage;
