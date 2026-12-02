import { ORB_SOURCES } from "./hero";

// A plain URL, or a responsive image (the same srcSet / sizes as its <img>, so the preload fetches the file it shows).
export type PreloadImage = string | { src: string; srcSet: string; sizes: string };

// Images the top of / (PortfolioTop) waits for before the loader lifts: only the hero's first screen (the aura,
// which is the page's LCP image and is preloaded from site.html, and the light spirit's orb). The intro → portfolio
// folder's cards are below the fold: they load eagerly behind the hero (FolderCard) and are long decoded by the
// time the scroll reaches them, so they no longer hold the page (PageSpeed: LCP / Speed Index).
export const HERO_PRELOAD: readonly PreloadImage[] = [
  "/portfolio/hero/aura.webp",
  ORB_SOURCES,
];

// Never hold the page longer than this on a slow or failing network; late images just stream in.
export const PRELOAD_TIMEOUT_MS = 8000;

// The loader (PageLoader) stays up at least this long from its first paint, in ms, then fades out. 0: it lifts as
// soon as the hero's images are decoded (a fixed minimum delayed LCP and Speed Index by the same amount).
export const LOADER_MIN_MS = 0;

// The loader's fade-out (PageLoader), in ms.
export const LOADER_FADE_MS = 300;
