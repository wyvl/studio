// The story-circle row above the feed: which circles are read, and the playlist
// the StoryViewer steps through when one is tapped.
import { INITIAL_STORY_SLIDES, TIMELINE_STORY_SLIDES } from "../data/storySlides";
import type { InfoKey, OrderedInfo } from "./infoOrder";
import type { ReadTimestamps } from "./infoReads";
import type { Story } from "./stories";

export interface StorySlide {
  url: string;
  caption?: string;
  // When set to a "video/*" type, `url` is treated as a bare Google Photos baseUrl:
  // the poster comes from `=w1080` and playback from the `=dv` stream.
  mediaType?: string | null;
  // Google Photos transcode state; anything other than "READY" (or null for photos)
  // means the `=dv` stream 404s, so we show the still poster instead.
  videoStatus?: string | null;
}

export interface StoryPlaylistItem {
  key: string;
  label: string;
  slides: StorySlide[];
}

const ALL_INFO_KEYS: InfoKey[] = ["timeline", "ceremony", "vow", "iceCream", "reception", "demo", "demo1"];
// Circles that show stories attached from posts (after any bundled slides).
const STORYABLE_KEYS = new Set<string>(["demo", "demo1", "ceremony", "vow", "iceCream", "reception"]);

const formatEventTime = (iso: string): string =>
  new Date(iso).toLocaleString(undefined, {
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
  });

// A circle counts as read only if this user's last-read time is at or after its newest
// story, so a freshly-posted story makes it unread again for everyone, not just users
// who hadn't opened it yet.
export const readCircleIds = (stories: Story[], readAt: ReadTimestamps): Set<string> => {
  const latestStoryTimeByKey: Record<string, string> = {};
  for (const s of stories) {
    if (!s.createdAt) continue;
    if (!latestStoryTimeByKey[s.person] || s.createdAt > latestStoryTimeByKey[s.person]) {
      latestStoryTimeByKey[s.person] = s.createdAt;
    }
  }

  return new Set(
    ALL_INFO_KEYS.filter((key) => {
      const readTimestamp = readAt[key];
      if (!readTimestamp) return false;
      const latestContentTime = latestStoryTimeByKey[key];
      if (latestContentTime && latestContentTime > readTimestamp) return false;
      return true;
    })
  );
};

export const buildStoryPlaylist = (orderedInfos: OrderedInfo[], stories: Story[]): StoryPlaylistItem[] =>
  orderedInfos
    .map((item) => {
      if (item.key === "timeline") {
        return { key: item.key, label: item.label, slides: TIMELINE_STORY_SLIDES };
      }

      if (STORYABLE_KEYS.has(item.key)) {
        const postedSlides = stories
          .filter((s) => s.person === item.key && s.baseUrl)
          .map((s) => ({ url: s.baseUrl as string, mediaType: s.mimeType }));

        const slides = [...(INITIAL_STORY_SLIDES[item.key] ?? []), ...postedSlides];
        if (slides.length > 0) {
          return { key: item.key, label: item.label, slides };
        }
      }

      return {
        key: item.key,
        label: item.label,
        slides: [
          {
            url: item.background as string,
            caption: item.time ? formatEventTime(item.time) : undefined,
          },
        ],
      };
    })
    .filter((item) => item.slides.length > 0);
