import type { StorySlide } from "../utils/storyCircles";

// Bundled story media, served from public/wedding-event-app/.

// Hard-coded video slides for the "Timeline" story circle, in order. Files live in
// public/wedding-event-app/timeline-stories/ and are served from the site root.
export const TIMELINE_STORY_SLIDES: StorySlide[] = [
  { url: "/wedding-event-app/timeline-stories/1.mp4", mediaType: "video/mp4" },
  { url: "/wedding-event-app/timeline-stories/2.mp4", mediaType: "video/mp4" },
  { url: "/wedding-event-app/timeline-stories/3.mp4", mediaType: "video/mp4" },
];

// Hard-coded initial slides shown first in each story circle, before any slides
// attached from posts. Files live in public/wedding-event-app/other-stories/.
export const INITIAL_STORY_SLIDES: Record<string, StorySlide[]> = {
  ceremony: [{ url: "/wedding-event-app/other-stories/ceremony.mp4", mediaType: "video/mp4" }],
  vow: [
    { url: "/wedding-event-app/other-stories/vow1.jpg" },
    { url: "/wedding-event-app/other-stories/vow2.jpg" },
  ],
  iceCream: [{ url: "/wedding-event-app/other-stories/icecream.jpg" }],
  reception: [
    { url: "/wedding-event-app/other-stories/seatingplan.jpg" },
    { url: "/wedding-event-app/other-stories/menu.mp4", mediaType: "video/mp4" },
  ],
};

// Local story videos bundled with the site. Preloaded as soon as the event app
// mounts so opening a story circle plays instantly instead of buffering.
export const LOCAL_STORY_VIDEOS: string[] = [
  ...TIMELINE_STORY_SLIDES,
  ...Object.values(INITIAL_STORY_SLIDES).flat(),
]
  .map((slide) => slide.url)
  .filter((url) => url.endsWith(".mp4"));
