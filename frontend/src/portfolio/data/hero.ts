// Portfolio hero (docs/designs/2026-11-25-portfolio-hero-dock.md). Every number is Figma px, transcribed
// from the "redesign" page frames: "night mode" / "day mode" (rest) and "moved state" (pointer at (−1, +1)).
// Stage coordinates are relative to the Figma frame "main content" (origin 333, 240.31 in the 1728 frame).

export const STAGE = { width: 1009, height: 668 } as const;

// Responsive fit of the stage box: clamp(min, min((vw − gutter) / fitWidth, (hero h − dockSpace) / fitHeight), 1).
// Without parallax (touch, reduced motion) there is no travel to leave room for, so the stage itself is fit
// (stillFitWidth): on a 375px phone that's ≈0.35 instead of 0.32. min keeps 320px phones inside the window.
// Above the phone breakpoint (site.css `phone:`, max-width 760px) the stage is simply desktopWidth of the window.
export const STAGE_FIT = {
  min: 0.28, gutter: 32, fitWidth: 1100, stillGutter: 24, stillFitWidth: STAGE.width, dockSpace: 140, fitHeight: 700,
  phoneMax: 760, desktopWidth: 0.55,
} as const;

// Hero height: the full (small) viewport, but never shorter than this; low enough for landscape phones.
export const HERO_MIN_H = "min-h-[360px]";

// Pointer smoothing (the spec's lerp) and the shared perspective for every layer's tilt.
export const POINTER_SPRING = { stiffness: 120, damping: 20, mass: 0.6 } as const;
export const PERSPECTIVE = 1000;

// Depth per layer (spec §3). Each layer is scaled by (PERSPECTIVE − z) / PERSPECTIVE, so the rest state
// stays pixel-identical to Figma.
export const LAYER_Z = { aura: -80, echo: -20, spirit: 10, lockup: 30 } as const;   // rings: RING_PARALLAX

// Rest → "moved state", in px. x is multiplied by −nx and y by ny.
export const LAYER_DELTA = {
  aura: { x: 16, y: -24, stretchY: 0.2 },   // .Gradients (504,317)→(520,293); Gradient h 479→576
  orbit: { x: 74, y: 34, scale: 0.026 },    // ORBIT LINE (419,240)→(493,274); ring widths 677→695, 884→907
  spirit: { x: 67, y: 34 },                 // "0 0" (802,254)→(869,288)
  lockup: { x: 87, y: -10 },                // DESIGN (333,458)→(420,448)
} as const;

// Echo position relative to the sharp text: rest (night/day mode) and moved (the DESIGN pair in "moved state").
export const ECHO_OFFSET = { rest: { x: 49, y: -17 }, moved: { x: 38, y: 22 } } as const;

// Degrees at |n| = 1. Figma draws the moved lockup as rotate(6.75deg) skewX(−6.99deg).
export const LOCKUP_TILT = { rotateZ: 6.75, rotateY: 12, rotateX: 8 } as const;
// The orbit tilts like the lockup, so rings and text read as one 2.5D plane, plus Figma's literal slant
// (skewX −6.99° at nx = −1) so the rings shear with the text instead of only rotating.
export const ORBIT_TILT = { ...LOCKUP_TILT, skewX: 6.99 } as const;

// ---------- Layer boxes (stage px) ----------

// aura.svg = Figma "Neon Theme Swapper" export, including its 100px blur bleed.
export const AURA_BOX = { left: 9.06, top: -49.5, width: 888.516, height: 878.804 } as const;

// Ring SVG = Figma "ORBIT LINE" with the dots removed.
export const ORBIT_BOX = { left: 86.25, top: -0.8, width: 883.702, height: 669.625 } as const;

// Light spirit = Figma "0 0"; the orb (orb.webp, a 2× render of orb.svg: iOS Safari mangles its blur + noise
// filter in the scaled 3D stage) is drawn at (−100, −100) inside it (blur bleed).
export const SPIRIT_BOX = { left: 469.375, top: 13.69, width: 350.624, height: 327.157 } as const;
export const ORB_IMG = { left: -100, top: -100, width: 550.624, height: 527.157 } as const;
// The orb's sources: phones draw it ≈ 190–220 CSS px wide, so they get a 400 px file (orb-sm.webp, 2× of that)
// instead of the 2× one. `sizes` states the drawn width per breakpoint, not the layout box, so the browser picks by it.
export const ORB_SOURCES = {
  src: "/portfolio/hero/orb.webp",
  srcSet: "/portfolio/hero/orb-sm.webp 400w, /portfolio/hero/orb.webp 1102w",
  sizes: "(max-width: 1023px) 200px, 551px",
} as const;

// Lockup = Figma "DESIGN +ENGINEERING" frame; lines are relative to it.
export const LOCKUP_BOX = { left: 0, top: 200.69, width: 1009, height: 215 } as const;
export const LOCKUP_LINES = { design: { left: 0, top: 17 }, engineering: { left: 186, top: 99 } } as const;
// Figma: DESIGN has a drop shadow; +ENGINEERING an inner shadow (dark along the glyphs' top-left inner edges).
export const DESIGN_SHADOW = "0 4px 4px rgb(0 0 0 / 0.25)";
export const ENGINEERING_INNER_SHADOW = { dx: 4, dy: 4, blur: 2, opacity: 0.25 } as const;

// ---------- Orbits ----------

// Figma ring vectors, drawn as-is. Ring A is a stroked centerline; ring B was outlined in Figma, so it is
// filled, and TRACK_B is its centerline (the average of the outline's two sides).
export const RING_PATHS = {
  a: "M63.0443 34.7533C150.775 -52.1752 347.242 34.7533 512.817 215.098C678.393 395.442 748.825 583.571 684.572 645.848C611.669 715.91 402.845 619.899 237.27 439.555C71.6938 259.211 -22.2149 119.087 63.0443 34.7533Z",
  b: "M852.163 494.312L851.405 494.154C847.179 515.541 831.845 533.762 807.515 548.288C783.185 562.813 749.931 573.596 710.041 580.116C630.269 593.155 524.124 589.12 410.211 564.069L410.052 564.827L409.894 565.586C523.951 590.669 630.297 594.726 710.305 581.649C750.306 575.111 783.764 564.283 808.315 549.625C832.866 534.968 848.583 516.433 852.922 494.471L852.163 494.312ZM410.052 564.827L410.211 564.069C296.288 539.015 197.351 500.014 129.058 456.477C94.9092 434.707 68.4592 411.825 51.6205 389.02C34.783 366.215 27.6033 343.557 31.8289 322.171L31.0702 322.012L30.3116 321.854C25.9721 343.817 33.3862 366.919 50.3813 389.937C67.3754 412.953 93.997 435.957 128.238 457.786C196.726 501.447 295.846 540.505 409.894 565.586L410.052 564.827ZM31.0702 322.012L31.8289 322.171C36.055 300.782 51.3173 282.545 75.5454 267.959C99.7736 253.373 132.897 242.484 172.67 235.782C252.211 222.378 358.184 225.745 472.34 249.582L472.49 248.822L472.64 248.062C358.345 224.195 252.173 220.807 172.399 234.25C132.515 240.971 99.1889 251.906 74.7405 266.625C50.292 281.344 34.6507 299.893 30.3116 321.854L31.0702 322.012ZM472.49 248.822L472.34 249.582C586.495 273.419 685.6 313.087 754.004 357.594C788.208 379.85 814.701 403.293 831.569 426.54C848.437 449.788 855.63 472.766 851.405 494.154L852.163 494.312L852.922 494.471C857.261 472.509 849.835 449.089 832.816 425.633C815.796 402.177 789.135 378.61 754.836 356.293C686.233 311.657 586.937 271.928 472.64 248.062L472.49 248.822Z",
} as const;

export type RingId = keyof typeof RING_PATHS;

// The paths the satellites ride on (dot centers stay exactly on the line).
export const RING_TRACKS = {
  a: RING_PATHS.a,
  b: "M852.163 494.312C847.881 515.987 832.356 534.365 807.915 548.957C783.475 563.548 750.119 574.353 710.173 580.882C630.283 593.940 524.038 589.894 410.053 564.827C296.067 539.760 197.038 500.731 128.648 457.131C94.453 435.332 67.917 412.389 51.001 389.478C34.085 366.567 26.788 343.687 31.070 322.012C35.353 300.337 50.805 281.945 75.143 267.292C99.481 252.639 132.706 241.728 172.534 235.016C252.192 221.592 358.264 224.970 472.490 248.822C586.716 272.673 685.917 312.372 754.420 356.943C788.671 379.230 815.249 402.735 832.192 426.087C849.136 449.438 856.446 472.638 852.163 494.312Z",
} as const satisfies Record<RingId, string>;

// Seconds per lap: the two rings run at clearly different speeds (ring A about 2.5× faster).
export const RING_PERIOD_S = { a: 12, b: 28 } as const satisfies Record<RingId, number>;
export const TRACK_SAMPLES = 720;   // lookup-table resolution per ring

// Each ring's depth axis, shared by the line and the satellites. proj = (p − c) · u; depth = proj / far when
// proj > 0, proj / near otherwise, so depth runs −1 (nearest) … +1 (farthest). The line through c perpendicular
// to u is where the ring passes from behind the lockup and the spirit (depth > 0) to in front of them.
// Both rings put their top arc behind and their bottom arc in front, so the type sits inside the orbits:
// - a (the tall ring): split level, at the gap between DESIGN and +ENGINEERING, so it passes behind DESIGN
//   and in front of +ENGINEERING.
// - b (the flat ring): split along its long axis, like a tilted circle, so it is behind the type along
//   its top and in front of it only below it.
// near / far = the largest |proj| on each side, measured from RING_TRACKS; re-measure if a ring path changes.
export const RING_DEPTH = {
  a: { cx: 374.95, cy: 300, ux: 0, uy: -1, near: 368.8, far: 299.2 },
  b: { cx: 441.62, cy: 408.2, ux: 0.205, uy: -0.9788, near: 159.8, far: 162.3 },
} as const satisfies Record<RingId, { cx: number; cy: number; ux: number; uy: number; near: number; far: number }>;

// The two rings sit at different depths, so they slide against each other as the pointer moves: each one's
// share of LAYER_DELTA.orbit (x, y and scale) and its z. The flat ring is nearer than the tall one.
export const RING_PARALLAX = {
  a: { move: 0.7, z: -30 },
  b: { move: 1.3, z: 25 },
} as const satisfies Record<RingId, { move: number; z: number }>;

// The line fades with depth (opacity at depth −1 / 0 / +1) and is thickened on the near side: an extra
// stroke of NEAR_WIDTH px on the centerline, fully on at depth −1 and gone by depth NEAR_WIDTH_UNTIL.
export const RING_FADE = { near: 1, middle: 0.72, far: 0.22 } as const;
export const RING_NEAR_WIDTH = 2.6;
export const RING_NEAR_WIDTH_UNTIL = 0.1;
// The near half passes over the white type, so it gets a faint shadow (same language as DESIGN_SHADOW).
export const RING_NEAR_SHADOW = { dy: 2, blur: 1.5, opacity: 0.22 } as const;

export const SATELLITE_RADIUS = 7.2;
export const SATELLITE_BACK_OPACITY = 0.4;

// Figma dot centers (ring-SVG px); each dot starts at the nearest point of its track.
export const SATELLITES: readonly { ring: RingId; x: number; y: number }[] = [
  { ring: "a", x: 366.5, y: 85.4 },    // 497:2348
  { ring: "a", x: 38.2, y: 159.5 },    // 497:2350
  { ring: "a", x: 449.4, y: 613.3 },   // 497:2352
  { ring: "a", x: 670.5, y: 437.0 },   // 497:2353
  { ring: "b", x: 837.1, y: 527.1 },   // 497:2354
  { ring: "b", x: 99.1, y: 434.1 },    // 497:2346, the stray dot from BG GRADIENT, moved onto ring B
];

// Orbit name label (docs/designs/2026-12-02-portfolio-orbit-name-label-companion-taps.md §1): rides ring B just behind
// `satellite`, a few px off the line, reading upright on both arcs (it flips at the tips). Ring-SVG px. Tune.
export const ORBIT_LABEL = {
  ring: "b",
  satellite: 5,                 // index into SATELLITES; must be on `ring`
  name: "Vivian Lee",
  title: { developer: "Product Engineer", designer: "Product Designer" },   // per PortfolioVariant (owner, 2026-12-02)
  place: "Brisbane/Remote",
  fontSize: 14,
  phone: { fontSize: 28 },      // ≤ STAGE_FIT.phoneMax: the name only, ≈ 9–10 CSS px on a phone (owner, 2026-12-02)
  weight: [600, 400, 400],      // per part
  partOpacity: [1, 0.72, 0.72], // per part, × the layer opacity
  partSpaces: 3,                // non-breaking spaces between parts (SVG collapses ordinary repeated spaces)
  letterSpacing: "0.04em",
  dotGap: 10,                   // px of track between the dot's edge and the text
  offsetPx: 9,                  // baseline distance from the line, on the glyphs' side
  frontOpacity: 0.92,
  backOpacity: SATELLITE_BACK_OPACITY,   // dimmed behind, like the dots
  flip: { hideBelow: 0.04, showAbove: 0.22 },   // |depth| of the label's middle: hidden below, fully shown above
} as const;

// ---------- Light spirit ----------

// SPIRIT_BOX px. Heights differ on purpose (Rectangle 64 / 65); every scaleY multiplies these.
export const EYES = [
  { id: "l", x: 187.625, y: 89, w: 25, h: 48, displace: 20.2 },
  { id: "r", x: 258.625, y: 89, w: 25, h: 43, displace: 22.2 },
] as const;
export const EYE_GRAIN = { baseFrequency: 0.25, numOctaves: 3, seed: 1842 } as const;

// The eyes may look anywhere as long as they stay inside the orb, overflowing it by at most 5%.
// ORB = the orb shape's bounds in SPIRIT_BOX px (it fills the box), approximated as an ellipse.
export const ORB = { cx: 175.3, cy: 163.6, rx: 175.3, ry: 163.6 } as const;
export const GAZE_OVERFLOW = 0.05;
export const GAZE_BOTTOM_INSET = 0.05;   // looking down, the eyes stop 5% (of ry) further inside than elsewhere
export const GAZE_REACH = 400;   // px from the spirit where the eyes reach the edge of their travel
export const GAZE_SPRING = { stiffness: 200, damping: 22 } as const;

// Expressions (Figma "game 1 and character emotion", owner-confirmed 2026-12-01): per-eye { sx, sy } multipliers on
// EYES and a body squash. The eyes keep their sizes while they follow the pointer (owner, 2026-12-02: only the glance
// reaction makes one eye bigger than the other; the old `looking` lead / trail eyes are removed); asleep: flat dashes, the body wider and shorter (anchored at its bottom); held: two big, equal, round eyes
// (≈ 50 × 66 SPIRIT_BOX px from EYES' 25 × 48 / 25 × 43); happy: the squint after dock engagement. The old `alert`
// and `idle` moods are removed. Exact sizes: tune visually.
type EyeScale = { sx: number; sy: number; dx?: number };   // dx: SPIRIT_BOX px the eye shifts sideways
// held: Figma "0 3" puts the two big eyes far apart, at ≈ 30% and 69% of the body's width (ORB: 106 and 243 px), so
// they never merge into one blob; 2× wide ≈ 50 × 66 px each (owner, 2026-12-02: narrower than the 2.8× / 70 px).
export const EXPRESSIONS = {
  neutral: { l: { sx: 1, sy: 1 }, r: { sx: 1, sy: 1 }, body: { sx: 1, sy: 1 } },
  happy: { l: { sx: 1, sy: 0.55 }, r: { sx: 1, sy: 0.55 }, body: { sx: 1, sy: 1 } },
  asleep: { l: { sx: 1.35, sy: 0.1 }, r: { sx: 1.35, sy: 0.1 }, body: { sx: 1.12, sy: 0.86 } },
  held: { l: { sx: 2, sy: 1.375, dx: -94 }, r: { sx: 2, sy: 1.535, dx: -28 }, body: { sx: 1.04, sy: 1.04 } },
} as const satisfies Record<string, { l: EyeScale; r: EyeScale; body: EyeScale }>;
// The room kept around each eye when working out how far the gaze may travel (spiritGaze.maxTravel): the size of the
// removed `looking` lead eye, so the gaze reaches exactly as far as before.
export const GAZE_EYE_ROOM = { sx: 1.12, sy: 1.2 } as const;
export const EXPRESSION_TIMING = {
  happyMs: 600,
  releaseHappyMs: 400,    // the squint after a drop
} as const;
// After idleMs with no activity, roll `chance` every idleMs to fall asleep; asleep, breathe (± amp of the height).
// It sleeps at most maxMs (owner, 2026-12-01: 2 s), then wakes on its own and looks around again.
export const SLEEP = { idleMs: 3000, maxMs: 2000, chance: 0.4, enterSec: 0.6, wakeSec: 0.25, breathe: { amp: 0.02, periodSec: 3.2 } } as const;
export const ASLEEP_GAZE_DY = 0.15;   // asleep, the eyes sit this share of ORB.ry low
export const MOOD_SPRING = { stiffness: 300, damping: 24 } as const;

// Tap reactions on the companion (docs/designs/2026-12-02-portfolio-orbit-name-label-companion-taps.md §2c; owner,
// 2026-12-02: the cycle in REACTION_ORDER). Every frame moves the orb and the eyes together. Keyframes at `at` (0 … 1 of `sec`), eased easeInOut between frames. Eye and body
// sx / sy are multipliers (default 1); body x / y are SPIRIT_BOX px and rotate degrees (default 0); gaze is in units of
// the eyes' maximum travel ((0, 0) centred, |g| ≤ 1). A channel a frame omits is neutral there, except that a reaction
// may end a whole number of turns round (spin): the hook snaps rotate back to 0 afterwards. Tune.
export type ReactionId = "glance" | "hop" | "wink" | "spin" | "giggle" | "shy" | "jelly" | "stretch" | "puff" | "dash";
export type BodyPose = { x?: number; y?: number; rotate?: number; sx?: number; sy?: number };
export type ReactionFrame = { at: number; gaze?: readonly [number, number]; l?: EyeScale; r?: EyeScale; body?: BodyPose };

const BIG = { sx: 1.25, sy: 1.3 };     // glance: the eye on the side it looks toward
const SMALL = { sx: 0.9, sy: 0.85 };   // glance: the other eye
const UP_EYES = { sx: 1.05, sy: 1.15 };
const DOWN_EYES = { sx: 1, sy: 0.85 };
const lookLeft = { gaze: [-0.8, 0], l: BIG, r: SMALL } as const;
const lookRight = { gaze: [0.8, 0], l: SMALL, r: BIG } as const;
const OPEN = { sx: 1.1, sy: 1.1 };         // wink: the open eye
const SHUT = { sx: 1.1, sy: 0.12 };        // wink: the closed eye
const GIGGLE_UP = { sx: 1.1, sy: 0.4 };    // giggle: happy squint, on the bounce up
const GIGGLE_DOWN = { sx: 1.1, sy: 0.35 };
const SLIT = { sx: 1.05, sy: 0.2 };        // stretch: eyes almost shut
const SHY_EYES = { sx: 0.85, sy: 0.8 };
const shyAway = { gaze: [0.7, 0.6], l: SHY_EYES, r: SHY_EYES, body: { x: 8, y: 4, rotate: 10, sx: 0.94, sy: 0.94 } } as const;

export const REACTIONS: Record<ReactionId, { sec: number; frames: readonly ReactionFrame[] }> = {
  // look left (left eye big), then right (right eye big), swaying with a small hop on each side
  glance: {
    sec: 1.4,
    frames: [
      { at: 0 },
      { at: 0.12, ...lookLeft, body: { x: -8, y: -10 } },
      { at: 0.24, ...lookLeft, body: { x: -16, rotate: -6 } },
      { at: 0.45, ...lookLeft, body: { x: -16, rotate: -6 } },
      { at: 0.57, body: { y: -10 } },
      { at: 0.69, ...lookRight, body: { x: 16, rotate: 6 } },
      { at: 0.88, ...lookRight, body: { x: 16, rotate: 6 } },
      { at: 1 },
    ],
  },
  // two bounces with squash and stretch; the eyes look up on the way up and down on landing
  hop: {
    sec: 1.3,
    frames: [
      { at: 0 },
      { at: 0.1, gaze: [0, 0.3], body: { sx: 1.06, sy: 0.9 } },
      { at: 0.28, gaze: [0, -0.9], l: UP_EYES, r: UP_EYES, body: { y: -28, sx: 0.95, sy: 1.08 } },
      { at: 0.42, gaze: [0, 0.8], l: DOWN_EYES, r: DOWN_EYES, body: { sx: 1.08, sy: 0.88 } },
      { at: 0.6, gaze: [0, -0.9], l: UP_EYES, r: UP_EYES, body: { y: -20, sx: 0.96, sy: 1.06 } },
      { at: 0.74, gaze: [0, 0.7], l: DOWN_EYES, r: DOWN_EYES, body: { sx: 1.06, sy: 0.9 } },
      { at: 1 },
    ],
  },
  // closes the right eye and leans into it; the gaze slides that way and the open eye grows a little
  wink: {
    sec: 1.1,
    frames: [
      { at: 0 },
      { at: 0.2, gaze: [0.5, -0.2], l: OPEN, r: SHUT, body: { x: 6, rotate: 8, sy: 0.96 } },
      { at: 0.6, gaze: [0.5, -0.2], l: OPEN, r: SHUT, body: { x: 6, rotate: 8, sy: 0.96 } },
      { at: 0.75, gaze: [0.2, 0], body: { x: 2, y: -4, rotate: 2 } },
      { at: 1 },
    ],
  },
  // quick little bounces, rocking side to side; the squinting eyes bob in time
  giggle: {
    sec: 1.2,
    frames: [
      { at: 0 },
      { at: 0.1, gaze: [0, -0.3], l: GIGGLE_UP, r: GIGGLE_UP, body: { y: -4, sx: 1.04, sy: 0.96 } },
      { at: 0.2, gaze: [0, 0.1], l: GIGGLE_DOWN, r: GIGGLE_DOWN, body: { rotate: -4 } },
      { at: 0.3, gaze: [0, -0.3], l: GIGGLE_UP, r: GIGGLE_UP, body: { y: -4, rotate: 4 } },
      { at: 0.4, gaze: [0, 0.1], l: GIGGLE_DOWN, r: GIGGLE_DOWN, body: { rotate: -4 } },
      { at: 0.5, gaze: [0, -0.3], l: GIGGLE_UP, r: GIGGLE_UP, body: { y: -4, rotate: 4 } },
      { at: 0.6, gaze: [0, 0.1], l: GIGGLE_DOWN, r: GIGGLE_DOWN, body: { rotate: -3 } },
      { at: 0.7, gaze: [0, -0.3], l: GIGGLE_UP, r: GIGGLE_UP, body: { y: -3, rotate: 2 } },
      { at: 1 },
    ],
  },
  // crouches, leaps into a full turn with the eyes looking up and widening at the top, squashes on landing
  spin: {
    sec: 1.3,
    frames: [
      { at: 0 },
      { at: 0.15, gaze: [0, 0.5], l: { sx: 1, sy: 0.8 }, r: { sx: 1, sy: 0.8 }, body: { sx: 1.1, sy: 0.86 } },
      { at: 0.3, gaze: [0, -0.8], l: { sx: 1.1, sy: 1.2 }, r: { sx: 1.1, sy: 1.2 }, body: { y: -24, rotate: 120 } },
      { at: 0.55, gaze: [0, -0.4], l: { sx: 1.2, sy: 1.25 }, r: { sx: 1.2, sy: 1.25 }, body: { y: -26, rotate: 360 } },
      { at: 0.75, gaze: [0, 0.6], l: DOWN_EYES, r: DOWN_EYES, body: { sx: 1.08, sy: 0.9, rotate: 360 } },
      { at: 1, body: { rotate: 360 } },
    ],
  },
  // shrinks and turns away, eyes down and small; peeks back once, then hides again
  shy: {
    sec: 1.4,
    frames: [
      { at: 0 },
      { at: 0.2, ...shyAway },
      { at: 0.5, ...shyAway },
      { at: 0.62, gaze: [-0.3, 0], l: { sx: 1, sy: 1.05 }, r: { sx: 1, sy: 1.05 }, body: { x: 6, rotate: 6 } },
      { at: 0.78, ...shyAway },
      { at: 1 },
    ],
  },
  // wobbles like jelly in place (wide-short ↔ tall-thin, dying away); the eyes jiggle one beat behind the body
  jelly: {
    sec: 1.2,
    frames: [
      { at: 0 },
      { at: 0.12, gaze: [0, 0.2], body: { sx: 1.15, sy: 0.86 } },
      { at: 0.27, gaze: [0, -0.2], l: { sx: 1.12, sy: 0.85 }, r: { sx: 1.12, sy: 0.85 }, body: { sx: 0.9, sy: 1.12 } },
      { at: 0.42, gaze: [0, 0.15], l: { sx: 0.9, sy: 1.12 }, r: { sx: 0.9, sy: 1.12 }, body: { sx: 1.1, sy: 0.9 } },
      { at: 0.57, gaze: [0, -0.1], l: { sx: 1.08, sy: 0.9 }, r: { sx: 1.08, sy: 0.9 }, body: { sx: 0.94, sy: 1.07 } },
      { at: 0.72, l: { sx: 0.95, sy: 1.06 }, r: { sx: 0.95, sy: 1.06 }, body: { sx: 1.04, sy: 0.96 } },
      { at: 0.86, l: { sx: 1.03, sy: 0.97 }, r: { sx: 1.03, sy: 0.97 }, body: { sx: 0.98, sy: 1.02 } },
      { at: 1 },
    ],
  },
  // a slow, tall stretch with a little tilt while the eyes close to slits and look up; relaxes, then blinks awake
  stretch: {
    sec: 1.8,
    frames: [
      { at: 0 },
      { at: 0.1, gaze: [0, 0.2], l: { sx: 1, sy: 0.85 }, r: { sx: 1, sy: 0.85 }, body: { sx: 1.04, sy: 0.95 } },
      { at: 0.4, gaze: [0, -0.5], l: SLIT, r: SLIT, body: { y: -6, rotate: -5, sx: 0.9, sy: 1.2 } },
      { at: 0.6, gaze: [0, -0.5], l: SLIT, r: SLIT, body: { y: -6, rotate: -6, sx: 0.9, sy: 1.2 } },
      { at: 0.78, gaze: [0, 0.2], l: { sx: 1, sy: 0.3 }, r: { sx: 1, sy: 0.3 }, body: { sx: 1.06, sy: 0.92 } },
      { at: 0.88, body: { sx: 1.02, sy: 0.98 } },
      { at: 0.92, l: { sx: 1, sy: 0.1 }, r: { sx: 1, sy: 0.1 } },   // blink
      { at: 0.96 },
      { at: 1 },
    ],
  },
  // breathes in and puffs up round with bulging eyes, holds, then pops back small with the eyes squeezed shut
  puff: {
    sec: 1.3,
    frames: [
      { at: 0 },
      { at: 0.1, gaze: [0, 0.3], l: { sx: 1, sy: 0.8 }, r: { sx: 1, sy: 0.8 }, body: { sx: 0.96, sy: 0.96 } },
      { at: 0.4, gaze: [0, -0.2], l: BIG, r: BIG, body: { sx: 1.15, sy: 1.15 } },
      { at: 0.6, gaze: [0, -0.2], l: BIG, r: BIG, body: { rotate: 2, sx: 1.17, sy: 1.17 } },
      { at: 0.68, gaze: [0, 0.2], l: { sx: 1.1, sy: 0.12 }, r: { sx: 1.1, sy: 0.12 }, body: { sx: 0.9, sy: 0.9 } },
      { at: 0.8, body: { y: -6, sx: 1.04, sy: 0.97 } },
      { at: 0.9, body: { sx: 0.98, sy: 1.01 } },
      { at: 1 },
    ],
  },
  // winds up, zooms off to the left with the eyes leading, brakes, looks back, zips home and wobbles to a stop
  dash: {
    sec: 1.5,
    frames: [
      { at: 0 },
      { at: 0.1, gaze: [-0.8, 0], l: { sx: 1.05, sy: 1.05 }, r: { sx: 1.05, sy: 1.05 }, body: { x: 6, rotate: 4, sx: 0.94, sy: 1.04 } },
      { at: 0.3, gaze: [-0.8, 0], body: { x: -110, rotate: -8, sx: 1.12, sy: 0.92 } },
      { at: 0.4, gaze: [-0.4, 0], body: { x: -118, rotate: 6, sx: 0.96, sy: 1.04 } },
      { at: 0.55, gaze: [0.7, -0.1], l: { sx: 1.1, sy: 1.1 }, r: { sx: 1.1, sy: 1.1 }, body: { x: -110 } },
      { at: 0.75, gaze: [0.6, 0], body: { x: 10, rotate: 6, sx: 1.1, sy: 0.93 } },
      { at: 0.85, body: { x: -4, rotate: -4 } },
      { at: 0.93, body: { x: 2, rotate: 2 } },
      { at: 1 },
    ],
  },
};
// Taps cycle through this, from the start (owner, 2026-12-02).
export const REACTION_ORDER: readonly ReactionId[] = ["glance", "hop", "wink", "spin", "giggle", "shy", "jelly", "stretch", "puff", "dash"];   // taps cycle through this, from the start
export const TAP = { cancelSec: 0.15 } as const;   // a grab mid-reaction eases the reaction out over this

export const BLINK = { minMs: 3500, maxMs: 6000, closed: 0.08, durationMs: 140, doubleChance: 0.2, doubleGapMs: 180 } as const;

// Touch: the eyes wander instead of following a pointer; a tap holds the gaze for a moment.
// Mouse: the eyes follow the cursor, and start wandering once it has been still for idleMs.
export const WANDER = { minMs: 2000, maxMs: 4000, tapHoldMs: 1500, idleMs: 2500 } as const;

// Touch parallax: hold still this long to grab the stage (moving further than slopPx first is a scroll),
// then drag. The offset eases toward the "moved state" (tanh) instead of hitting a wall: dragging reach × the
// viewport gets ≈76% of the way, and the whole screen is usable drag room.
export const DRAG = { holdMs: 180, slopPx: 20, reach: 0.4 } as const;
