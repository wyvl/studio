import { useEffect, useState } from "react";
import { buildInfoOrder } from "../utils/infoOrder";
import { fetchReadTimestamps, markInfoRead, ReadTimestamps } from "../utils/infoReads";
import { buildStoryPlaylist, readCircleIds } from "../utils/storyCircles";
import type { Story } from "../utils/stories";

// The story-circle row: per-user read state (from the info_reads endpoint), the
// circles' order, and the StoryViewer playlist.
export default function useStoryCircles(userId: string | null, stories: Story[]) {
  const [readAt, setReadAt] = useState<ReadTimestamps>({});
  const [readLoaded, setReadLoaded] = useState(false);

  useEffect(() => {
    if (!userId) {
      setReadAt({});
      setReadLoaded(false);
      return;
    }
    fetchReadTimestamps(userId)
      .then(setReadAt)
      .catch((error) => console.error("Error fetching read state:", error))
      .finally(() => setReadLoaded(true));
  }, [userId]);

  const hasDemoStories = stories.some((s) => s.person === "demo" && s.baseUrl);
  const hasDemo1Stories = stories.some((s) => s.person === "demo1" && s.baseUrl);
  const readIds = readCircleIds(stories, readAt);

  const playlist = buildStoryPlaylist(
    buildInfoOrder({
      hasDemoStories,
      hasDemo1Stories,
      isDemoRead: readIds.has("demo"),
      isDemo1Read: readIds.has("demo1"),
    }),
    stories
  );

  const markRead = (key: string) => {
    if (!userId) return;
    const now = new Date().toISOString();
    setReadAt((prev) => ({ ...prev, [key]: now }));
    markInfoRead(userId, key)
      .then(setReadAt)
      .catch((error) => console.error("Error marking info as read:", error));
  };

  return { hasDemoStories, hasDemo1Stories, readIds, readLoaded, playlist, markRead };
}
