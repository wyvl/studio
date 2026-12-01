import type { SiteImageSrc } from "../../shared/site/components/Image";
import type { ScreenshotCrop } from "../components/Screenshot";
import type { ProjectId } from "./projects";

export { IPHONE_FRAME } from "./frames";

// The folder assembly that rises behind "PORTFOLIO" (docs/designs/2026-11-27-intro-to-portfolio-scroll-transition.md),
// Figma "scrolling into portfolio 5" › Group 2. Each piece's *unrotated* box is centred at C + (dx, dy), then rotated;
// all in Figma px × k (the scene scale). Rotations are CSS degrees (clockwise). Front → back within each layer.

// The whole assembly's bounding box at K5, relative to C; it is k4Rise lower at K4 and fully below the viewport
// (plus offscreenMargin) up to K3.
export const FOLDER_ASSEMBLY = { box: { dx: -444, dy: -362, w: 937, h: 595 }, k4Rise: 430, offscreenMargin: 40 } as const;

// L5, in front of the word: `Union`, Figma GLASS (radius 41, refraction 0.8, depth 20, light −45°) approximated
// with a 20.5px backdrop blur, a 20% fill and a light rim.
export const CLOUD = {
  w: 616,
  h: 336,
  dx: 5,
  dy: 47,
  path: "M221.714 0C278.662 3.01772e-05 326.603 33.7876 340.847 79.7305C354.133 73.0926 369.51 69.2998 385.899 69.2998C431.426 69.2998 469.15 98.5656 475.903 136.796C483.966 135.228 492.347 134.4 500.948 134.4C564.489 134.4 615.999 179.53 615.999 235.2C615.999 287.323 570.843 330.205 512.937 335.458V336H107.862V335.993C107.463 335.997 107.063 336 106.662 336C47.7545 336 0 294.161 0 242.55C0.00011295 190.939 47.7546 149.1 106.662 149.1C106.919 149.1 107.175 149.102 107.432 149.104C101.528 136.472 98.2735 122.644 98.2734 108.15C98.2734 48.4208 153.54 0 221.714 0Z",
  fill: "rgb(217 217 217 / 0.2)",
  backdropBlur: 20.5,
  rim: { width: 1.5, from: "rgb(255 255 255 / 0.6)" },
} as const;

export type FolderCardId = "analytics-bubbles" | "ds-app-home" | "wedding-invite-cover" | "editor-badge-exhibitor" | "guidelines-list";

export type FolderCard = {
  id: FolderCardId;
  project: ProjectId;         // the case study its landed "I believe" link scrolls to
  w: number;
  h: number;
  dx: number;
  dy: number;
  rotate: number;
  radius: number;
  shadow: string | null;      // unframed cards: box-shadow; framed cards: a drop-shadow() filter on the wrapper
  src: SiteImageSrc;
  alt: string;
  // Framed cards (Screenshot.tsx), owner 2026-11-29: desktop captures in the light browser window, mobile captures in
  // the iPhone. phone: w/h is the iPhone frame's box. web-light: w is the screenshot's width; the window hangs outside.
  frame?: "phone" | "web-light";
  url?: string;               // web-light: address-bar text
  width?: number;             // framed cards: the file's intrinsic px
  height?: number;
  crop?: ScreenshotCrop;      // legacy PNG: the screenshot inside its baked margin
};

// L3, behind the word: the cards, front → back (rendered back → front). Framed cards (`frame`) are
// pure screenshots drawn in Screenshot.tsx's iPhone or browser window; a phone's w/h are the frame's box. alt stays
// empty: the folder copies are decorative, and the landed "I believe" links carry the names
// (docs/designs/2026-11-29-portfolio-folder-spill-belief-links-satellites.md).
export const FOLDER_CARDS: readonly FolderCard[] = [
  { id: "analytics-bubbles", project: "analytics", w: 376, h: 212, dx: -231, dy: 69.5, rotate: -19.81, radius: 13, shadow: "drop-shadow(0 -12px 14.2px rgb(0 0 0 / 0.25))", src: "/portfolio/images/analytics-bubbles.webp", alt: "", frame: "web-light", url: "miro.com", width: 980, height: 551 },
  { id: "ds-app-home", project: "design-system", w: 254.1, h: 513.5, dx: 102.5, dy: -84, rotate: -3.04, radius: 0, shadow: null, src: "/portfolio/images/ds-app-home.webp", alt: "", frame: "phone", width: 350, height: 694, crop: { x: 26, y: 18, w: 298, h: 642 } },
  { id: "wedding-invite-cover", project: "wedding", w: 261.7, h: 528.9, dx: 249, dy: -67.5, rotate: 29.46, radius: 0, shadow: null, src: "/portfolio/images/wedding-invite-cover.webp", alt: "", frame: "phone", width: 430, height: 921 },
  { id: "editor-badge-exhibitor", project: "visual-editors", w: 212, h: 299, dx: -81, dy: -4, rotate: -9.44, radius: 0, shadow: "-24px 12px 18.5px -6px rgb(0 0 0 / 0.25), inset -14px 9px 5.8px 2px rgb(0 0 0 / 0.25)", src: "/portfolio/images/editor-badge-exhibitor.webp", alt: "" },
  { id: "guidelines-list", project: "guidelines", w: 334.6, h: 225.8, dx: -184.5, dy: 8, rotate: 40.17, radius: 9, shadow: "drop-shadow(0 4px 13px rgb(0 0 0 / 0.25))", src: "/portfolio/images/guidelines-list.webp", alt: "", frame: "web-light", url: "intellihr.com", width: 730, height: 493 },
];

// Phone shadows, as drop-shadow() on the flattened device image (it follows the device outline, not the box).
// phone-1's Figma shadow is 250px 50px 250px; a filter that large is painted once (the layer only moves), so it
// stays live rather than baked.
export const PHONE_SHADOW: Partial<Record<FolderCardId, string>> = {
  "ds-app-home": "drop-shadow(52px 65px 15.9px rgb(9 20 50 / 0.15))",
  "wedding-invite-cover": "drop-shadow(250px 50px 250px rgb(9 20 50 / 0.15))",
};

// Whole-assembly width — folder + cards (FOLDER_ASSEMBLY.box.w) — at K5 as a share of the viewport width (owner, 2026-11-29).
export const FOLDER_WIDTH_VW = { desk: 0.45, narrow: 0.75 } as const;   // desk: ≥ SEQ_FIT.deskMin (1024px); narrow: mobile + tablet
// CSS px of space above the assembly — from the description ("…since 2014.") to the top of the highest card — and
// below it (to the next section). The top gap alone decides where the folder + word sit at K5 (no Figma floor).
export const FOLDER_SPACING = { top: { desk: 160, narrow: 120 }, bottom: 160 } as const;

// The blue folder (`Vector`): gradient #56B6FE → #7DC7FD (stop 0.909), userSpaceOnUse; inner shadow 0 4 4 #000/25%.
export const FOLDER = {
  w: 583,
  h: 413,
  dx: -1.5,
  dy: -4.5,
  path: "M583 367.111C583 379.282 576.858 390.954 565.924 399.559C554.991 408.165 540.162 413 524.7 413H58.3C42.8379 413 28.009 408.165 17.0757 399.559C6.1423 390.954 0 379.282 0 367.111V45.8889C0 33.7184 6.1423 22.0464 17.0757 13.4405C28.009 4.83471 42.8379 0 58.3 0H184.583C196.93 0 208.652 5.43316 216.632 14.8551L249.768 53.9782C257.748 63.4002 269.47 68.8333 281.817 68.8333H524.7C540.162 68.8333 554.991 73.668 565.924 82.2739C576.858 90.8797 583 102.552 583 114.722V367.111Z",
  gradient: { from: "#56B6FE", to: "#7DC7FD", stop: 0.909, x1: 47.93, y1: 0, x2: 251.01, y2: 432.03 },
} as const;

// After K5: the cards spill into "I believe" (docs/designs/2026-11-29-portfolio-folder-spill-belief-links-satellites.md).
// sp: 0 at the unpin (pp = 1) → 1 when the belief copy's centre is at landAt of the viewport height, over at least
// minTravelVh. Card i (FOLDER_CARDS order) moves over [i·stagger, i·stagger + dur]. Its path (cardSpillAt): up until it
// clears the folder's top (at least `lift`), sideways until it clears the folder's side, down past the folder's bottom,
// into its slot; clearance: the gap kept from the folder; riseShare / glideShare: the shares of the card's own time
// for the first two legs (assembly px). Reduced motion: a crossfade at reducedAt.
export const SPILL = {
  stagger: 0.1, dur: 0.6, lift: 60, clearance: 24, riseShare: 0.25, glideShare: 0.25,
  landAt: 0.55, minTravelVh: 0.35, reducedAt: 0.5, reducedFadeMs: 300,
} as const;

// The folder opens (owner, 2026-11-30, Figma "scrolling into portfolio 5" → "6"–"9"; reworked 2026-12-01,
// docs/designs/2026-12-01-portfolio-folder-open-sound-character-orbit-game.md). The blue back stays put. The glass
// front (cloud) tips open like a folder's front flap: after the unpin the folder scrolls up with the page, and only
// once its centre reaches `centreAt` of the viewport height does the flap open — a timed transition (not scrubbed)
// that tips about its bottom edge (rotateX, the "x-axis"), skews and slides along x, overshoots, and settles on
// Figma frame 6–9's shape (translate −24, −12; skew −14.6°; the flat scaleY 0.899 there is cos 26°, so a real
// rotateX 26° replaces it). Scrolling back above that point plays it in reverse. The card spill starts leadVh of
// scroll later, so the flap visibly opens first. The dock's Projects item scrolls to the open point.
// Reduced motion: no transition (the flap stays shut; the cards crossfade). Keys: assembly px / CSS deg, about the
// cloud box's bottom centre, interpolated linearly on the eased open progress. Tune visually.
export const FOLDER_OPEN = {
  centreAt: 0.7,   // owner, 2026-12-01: opens earlier, with the folder's centre 30% up from the bottom (was 0.5, then 0.6)
  leadVh: 0.06,
  duration: 0.9,                          // s
  perspective: 900,                       // px
  keys: [
    { at: 0, dx: 0, dy: 0, skewX: 0, rotateX: 0 },
    { at: 0.55, dx: -48, dy: -22, skewX: -22, rotateX: 34 },   // overshoot
    { at: 1, dx: -24, dy: -12, skewX: -14.6, rotateX: 26 },
  ],
  ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
} as const;

// Resting slots around the belief copy (CB), which sits on the left on /new desk (owner, 2026-11-29, Figma frame 8).
// desk: centre = CB left/right edge + dx·u, CB vertical centre + dy·u, u = clamp((section.width − CB.right) / 490, 0.7, 1);
// narrow: centre x = CB.left + fx·CB.width, y = CB top/bottom + dy. rho: landed width ÷ the card's Figma w.
// rotate: CSS deg. Starting values, tuned against frame 8/9 (desk) and a 390px phone (narrow).
export const BELIEF_SLOTS = {
  desk: {
    "ds-app-home":            { edge: "left",  dx: 150, dy: -250, rho: 0.55, rotate: -30 },
    "analytics-bubbles":      { edge: "left",  dx: 170, dy:  220, rho: 0.62, rotate:  15 },
    "editor-badge-exhibitor": { edge: "right", dx: 110, dy:   40, rho: 0.62, rotate:  -8 },
    "wedding-invite-cover":   { edge: "right", dx: 330, dy: -150, rho: 0.55, rotate:  20 },
    "guidelines-list":        { edge: "right", dx: 360, dy:  200, rho: 0.62, rotate: -20 },
  },
  narrow: {
    "ds-app-home":            { fx: 0.20, from: "top",    dy: -84, rho: 0.26, rotate: -14 },
    "wedding-invite-cover":   { fx: 0.80, from: "top",    dy: -80, rho: 0.26, rotate:  12 },
    "editor-badge-exhibitor": { fx: 0.13, from: "bottom", dy:  72, rho: 0.36, rotate:  -8 },
    "analytics-bubbles":      { fx: 0.48, from: "bottom", dy:  60, rho: 0.34, rotate:   8 },
    "guidelines-list":        { fx: 0.84, from: "bottom", dy:  76, rho: 0.34, rotate: -12 },
  },
} as const satisfies {
  desk: Record<FolderCardId, { edge: "left" | "right"; dx: number; dy: number; rho: number; rotate: number }>;
  narrow: Record<FolderCardId, { fx: number; from: "top" | "bottom"; dy: number; rho: number; rotate: number }>;
};
