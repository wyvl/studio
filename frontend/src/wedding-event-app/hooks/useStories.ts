import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  attachPhotoPostToStory,
  detachPhotoPostFromStory,
  fetchStories,
  Story,
  StoryPerson,
} from "../utils/stories";

export interface StoriesState {
  stories: Story[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  attach: (photoPostId: string, person: StoryPerson, callerUserID: string) => Promise<void>;
  detach: (storyId: string, callerUserID: string) => Promise<void>;
}

// Shared stories state so Post (rendered deep in the tree) can attach/detach without
// prop-drilling a refetch callback - parallel to PhotoPostsProvider.
export function useStoriesState(): StoriesState {
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setStories(await fetchStories());
    } catch (err: unknown) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Error loading stories");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refetch();
  }, [refetch]);

  const attach = useCallback(
    async (photoPostId: string, person: StoryPerson, callerUserID: string) => {
      await attachPhotoPostToStory({ callerUserID, photoPostId, person });
      await refetch();
    },
    [refetch]
  );

  const detach = useCallback(
    async (storyId: string, callerUserID: string) => {
      await detachPhotoPostFromStory({ id: storyId, callerUserID });
      await refetch();
    },
    [refetch]
  );

  return { stories, loading, error, refetch, attach, detach };
}

export const StoriesContext = createContext<StoriesState | null>(null);

export default function useStories(): StoriesState {
  const ctx = useContext(StoriesContext);
  if (!ctx) {
    throw new Error("useStories must be used within a StoriesProvider");
  }
  return ctx;
}
