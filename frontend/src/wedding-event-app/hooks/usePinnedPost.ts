import { useRef, useState } from "react";
import { fetchPhotoPostById } from "../utils/photoPosts";
import { fetchMediaItemsByIds } from "../utils/photoTokenManager";
import { ResolvedPhotoPost } from "./usePhotoPosts";

export interface PinnedPostState {
  pinnedPost: ResolvedPhotoPost | null;
  // True while a focusPinnedPost() fetch (post + its media) is in flight. EventApp
  // ORs this into Feed's loading prop so the feed only renders once both the pinned
  // post and the regular feed page have finished loading - otherwise the pinned row
  // pops in at the top after the feed has already painted.
  loading: boolean;
  focusPinnedPost: (photoPostId: string) => Promise<void>;
  dismissPinnedPost: () => void;
  patchPinnedPost: (id: string, patch: Partial<ResolvedPhotoPost>) => void;
}

// Tapping a notification pins its post as the first row of the feed. Plain hook (used
// once in EventApp), following the fetch-then-resolve-media shape of
// usePhotoPostsState.fetchAll.
export default function usePinnedPost(callerUserID?: string): PinnedPostState {
  const [pinnedPost, setPinnedPost] = useState<ResolvedPhotoPost | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const latestRequestRef = useRef<string | null>(null);

  const focusPinnedPost = async (photoPostId: string): Promise<void> => {
    latestRequestRef.current = photoPostId;
    setLoading(true);
    try {
      const post = await fetchPhotoPostById(photoPostId, callerUserID);
      if (latestRequestRef.current !== photoPostId) return; // superseded by a later tap
      if (!post) {
        console.warn(`usePinnedPost: photo post ${photoPostId} not found`);
        return;
      }
      const media = await fetchMediaItemsByIds([post.mediaItemId]);
      if (latestRequestRef.current !== photoPostId) return;
      const m = media.get(post.mediaItemId);
      setPinnedPost({
        ...post,
        baseUrl: m?.baseUrl ?? null,
        mediaType: m?.mimeType ?? null,
        videoStatus: m?.videoStatus ?? null,
      });
    } catch (err) {
      console.error("focusPinnedPost failed:", err);
    } finally {
      // Only the newest tap clears the flag - an earlier, superseded request
      // finishing must not unblock the feed while the newer fetch is still running.
      if (latestRequestRef.current === photoPostId) setLoading(false);
    }
  };

  const dismissPinnedPost = (): void => {
    latestRequestRef.current = null;
    setPinnedPost(null);
    setLoading(false);
  };

  const patchPinnedPost = (id: string, patch: Partial<ResolvedPhotoPost>): void => {
    setPinnedPost((prev) => (prev && prev.id === id ? { ...prev, ...patch } : prev));
  };

  return { pinnedPost, loading, focusPinnedPost, dismissPinnedPost, patchPinnedPost };
}
