import { FOLDER_CARDS } from "./folder";
import { IPHONE_FRAME } from "./frames";

// Images the top of /new (RedesignTop) waits for before the loader lifts: the hero's gradients and every
// piece of the intro → portfolio folder, so nothing pops in half-decoded mid-choreography.
export const HERO_PRELOAD: readonly string[] = [
  "/portfolio/hero/aura.png",
  "/portfolio/hero/orb.webp",
  IPHONE_FRAME.src,
  ...FOLDER_CARDS.map((c) => c.src),
];

// Never hold the page longer than this on a slow or failing network; late images just stream in.
export const PRELOAD_TIMEOUT_MS = 8000;

// The loader (PageLoader) stays up at least this long from its first paint, in ms, then fades out.
export const LOADER_MIN_MS = 2000;

// The loader's fade-out (PageLoader), in ms.
export const LOADER_FADE_MS = 500;
