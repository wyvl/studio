// Portfolio scroll choreography (docs/designs/2026-11-26-portfolio-scroll-companion.md): the travelling dock,
// the light-spirit companion, the YOU cursor and the introduction. Figma px from the portfolio frames
// "before scrolling", "scrolling state", "scrolled dock poisition" and "introduction"; stage px = Figma − (333, 240.31).
import { SPIRIT_BOX } from "./hero";

// Hero pin length, in small-viewport heights; p runs 0 → 1 across it.
export const RUNWAY_VH = 0.75;

// Phases on p. The shrink and the pointer reveal follow the dock's position; relocation starts as soon as
// the shrink finishes (while the dock is still moving) and finishes at p = 1 (or within relocateDurationSec
// after the dock reaches the bottom), so there is no dead scroll gap before the page scrolls down.
export const PHASE = {
  dock: [0, 0.96],         // dock: top → bottom
  relocateEnd: 1,          // the arc to the guide box finishes right as the runway ends
  relocateDurationSec: 1,  // time to finish reaching the left bottom corner after the dock reaches the bottom
} as const;

// Light spirit boxes in stage px (Figma − stage origin).
export const SPIRIT_REST = SPIRIT_BOX;                                                      // `0 0`
export const SPIRIT_SHRUNK = { left: 657, top: 113.69, width: 138, height: 128.8 } as const;  // `0 1`, scrolling state

export const COMPANION = {
  minWidth: 56,   // screen px floor; 138·s is ≈48 on a 375px phone
  dockGap: 70,    // Figma px × s between the guide box's bottom and the dock's top (desktop guide)
  gutter: 16,     // screen px minimum gutter from the viewport edges (plus the safe-area insets)
  phoneMax: 760,  // ≤ this width: guide box in the bottom-right corner (= STAGE_FIT.phoneMax, site.css `phone:`)
} as const;

// Above phone width (> COMPANION.phoneMax: tablet + desktop) the companion's whole box rests inside [edge, 1 − edge] of
// the viewport on both axes (owner, 2026-12-01): its home, section spots, intro spots and drops; not paths in flight
// or a drag in progress.
export const REST_BAND = { edge: 0.1 } as const;

// Drag (owner, 2026-12-01): hold the companion and drop it anywhere; above phone width a drop inside the edge band
// glides into the band (settleSec). It stays fixed to the viewport (even while scrolling) and glides home (returnSec)
// restMs after the release. gutter: screen px kept from the viewport edges while dragging.
// A press grabs once it moves further than slopPx (per pointer type) or after holdMs; a release before either is a tap
// (docs/designs/2026-12-02-portfolio-orbit-name-label-companion-taps.md §2a). Tune.
export const COMPANION_DRAG = {
  restMs: 10_000, settleSec: 0.35, returnSec: 0.6, gutter: 16,
  holdMs: 300,
  slopPx: { mouse: 4, pen: 6, touch: 10 },
} as const;

// Relocation arc: a quadratic Bézier from the shrunk box's centre A to the guide box's centre B, control point
// C = midpoint(A, B) + n · bulge · |AB|, with n = (dy, −dx) / |AB| for d = B − A (screen px, y down).
// The path's midpoint sits bulge/2 · |AB| off the chord. C is clamped inside the viewport by COMPANION.gutter.
export const RELOCATE_ARC = { bulge: 0.18 } as const;

// Companion pointer (`navigation 1`): the same 36×36 arrow as YOU, rotated −30° (hence the 49.2 bounding box).
// dx/dy = its bounding box's top-left relative to the spirit's box top-left; everything × k, k = spirit width / 138.
export const POINTER = { dx: 194, dy: 25, size: 36, box: 49.2, rotate: -30, fadeBand: 12, nudge: 8 } as const;   // fadeBand: screen px of dock travel; nudge: directional shift in spirit px

// Arrow ink (Figma `navigation 1` / `navigation 2`): fill + white outline + drop shadow 0 4 4 0 #000 @ 25%.
export const ARROW_INK = {
  you: "#9A69E9",
  companion: "#559AB3",
  outline: "#FFFFFF",
  shadow: "drop-shadow(0 4px 4px rgb(0 0 0 / 0.25))",
} as const;

// The `navigation` arrow, in a 36×36 glyph box at rotation 0. ARROW_HOTSPOT = its tip, i.e. the real pointer.
// TODO(owner): stand-in shape; replace with the Figma `navigation` component's exported path (only its fills,
// outline and shadow were read from Figma) and move the hotspot onto the new tip.
export const ARROW_PATH = "M5 4 L31 15 L19.5 18.5 L15.5 31 Z";
export const ARROW_HOTSPOT = { x: 5, y: 4 } as const;

// YOU cursor (`navigation 2`, rotation 0): arrow 36, smaller label pill (`Skill Group`) 50×21 at (+24, +24)
// (right-bottom corner of the arrow box), radius 20, fill #9A69E9, 2px white stroke inside, "YOU" Inter Regular 11, white.
// It shows only while a mouse is over the page and fades out in place when it leaves (fadeMs)
// (docs/designs/2026-12-01-portfolio-cursor-dock-hover-satellite-reveal.md §6).
export const YOU_CURSOR = {
  size: 36,
  label: { dx: 24, dy: 24, width: 50, height: 21, padX: 12, radius: 20, stroke: 2, fill: "#9A69E9" },
  fadeMs: 120,
} as const;

// triggerLine: typing starts once the headline's top rises past this share of the viewport height (0.5 = the middle).
// Phones (≤ COMPANION.phoneMax) use phoneTriggerLine: typing starts once the introduction is 30% up the screen.
export const TYPING = { charMs: 55, startDelayMs: 0, triggerLine: 0.5, phoneTriggerLine: 0.7, caretFadeMs: 600 } as const;

// Hero auto-scroll (docs/designs/2026-12-02-portfolio-hero-auto-scroll.md): above phone width, the first downward wheel or
// key at the top of the hero runway plays it to the typing trigger in one go. The word and the folder rising scroll
// natively; once the folder opens, the next downward input plays the cards falling into "I believe". Touch scrolls
// natively. Tune by eye.
export const AUTO_SCROLL = {
  armPx: 4,               // scrollY ≤ this = "at the top": the next downward input auto-plays
  durationMs: 1400,       // whole tween, top → landing
  spillDurationMs: 1800,  // second leg: the folder opening → every card landed in "I believe"
  spillCatchPx: 2,        // downward input from yOpen − this … (the dock's Projects lands on yOpen)
  spillEndTolPx: 40,      // … up to y1 − this plays the spill; past it, native
  runwayShareMin: 0.6,    // ≥ this share of the time is spent in the hero runway (dock travel + companion relocation)
  landBiasPx: 8,          // land this far past the trigger line, so the typing IntersectionObserver fires for sure
  externalTolPx: 2,       // scrollY off the last written value by more than this = someone else scrolled: cancel
  momentumIdleMs: 160,    // after landing, keep swallowing downward wheel until this long without one
  momentumMaxMs: 1200,    // … but never longer than this after landing
} as const;

export const DESCRIPTION_FADE = { duration: 0.7, ease: "easeInOut" } as const;
export const REDUCED_CROSSFADE_MS = 200;

export type IntroRunStyle = "hello" | "first" | "last";
export type IntroRun = { text: string; style: IntroRunStyle } | { break: true };

// Figma `introduction`. The headline is two lines of mixed runs; typing walks the runs in order (a line
// break takes no time). The description breaks after "engineering" (≥1024px; it wraps naturally below that).
export const INTRO_COPY = {
  headline: "Hello, I’m Vivian Lee",   // accessible name
  runs: [
    { text: "Hello, I’m", style: "hello" },
    { break: true },
    { text: "Vivian", style: "first" },
    { text: " ", style: "first" },
    { text: "Lee", style: "last" },
  ] as const satisfies readonly IntroRun[],
  description: ["Where design meets engineering", "crafting scalable design systems and thoughtful digital experiences since 2014."],
} as const;

// ---------- Intro → portfolio (docs/designs/2026-11-27-intro-to-portfolio-scroll-transition.md) ----------
// Figma "scrolling into portfolio 1–5". Offsets are Figma px × k (the scene scale, see the doc) unless marked × s.

// Extra pinned length after the intro scene pins, in small-viewport heights; pp runs 0 → 1 across it.
export const PORTFOLIO_RUNWAY_VH = { desk: 1.75, phone: 1.5 } as const;   // tunable (Open Questions)

// Keyframes on pp: K0 = 0, K5 = 1. Phones run the same word + folder path (the headline doesn't shift there).
export const SEQ_K = { k1: 0.2, k2: 0.45, k3: 0.6, k4: 0.8 } as const;

// Pin: the scene sticks when the headline's top is this share of the viewport height below the viewport top.
// Scene fit: k = min(vw / frameWidth, (vh − headlinePinnedTop) / span).
export const SEQ_FIT = { pinTop: 0.12, frameWidth: 1728, span: 983, deskMin: 1024 } as const;

export const HEADLINE_SHIFT = 157;   // Figma px × s, x only, K0 → K1

// Divider (`Rectangle 43` + dot `Vector`): fixed px, like the type. gap × s; hidden when shorter than minLength.
export const DIVIDER = { gap: 40, thickness: 1.55, radius: 4, dot: { w: 14.42, h: 14.82 }, minLength: 48 } as const;

// "PORTFOLIO" (proposal §4.3). Widths are Figma px at font-size 220 (× k); endWidthVw = 1863 / 1728.
// Tilt = matrix(0.935, 0.356, −0.881, 0.474) = rotate(20.85deg) skewX(−40.88deg) scaleY(0.7565), in that order.
// Blur in em, so it scales with the word: soft = 35.1 / 2 at 220px, sharp = 2.5 at 301px (§10.1 focus pull).
export const WORD = {
  text: "PORTFOLIO",
  k3Width: 1362,
  endWidthVw: 1.078,
  endFontPx: 301,                             // Figma font size at K4/K5 in the 1728 frame
  cDy: 708,                                   // C.y − headline top, Figma px × k
  origin: { k1: { dx: 184, dy: -178 }, k2: { dx: -643, dy: -345 } },   // left end of the centre line, from C
  tilt: { rotate: 20.85, skewX: -40.88, scaleY: 0.7565 },
  fadeIn: 0.3,                                // share of K0 → K1 for opacity 0 → 1
  blurEm: { soft: 17.55 / 220, sharp: 2.5 / 301 },
  focus: { sharpIn: [0, 0.7], softOut: [0.3, 1] },   // shares of K2 → K3: overlapping, so there's no opacity dip
  color: "#F2F2F2",
  tracking: "0.04em",
  weight: 851,
} as const;

// Outfit, subset to the seven glyphs in "PORTFOLIO" (variable axis range, so weight 851 resolves exactly).
// Injected by usePortfolioSequence by the portfolio.
export const WORD_FONT = {
  family: "Outfit",
  href: "https://fonts.googleapis.com/css2?family=Outfit:wght@100..900&text=PORTFOLI&display=swap",
} as const;

// Companion during the sequence. Box top-left offsets in Figma px × k; the spirit's size stays the guide size.
// rest: the intro rest spot R on ≥1024px = (guide x, headlinePinnedTop + restDy × s) (Figma `introduction`).
// pointerK5: bbox offset from the spirit box in spirit px (× spirit width / 138); rotations in CSS deg.
export const SEQ_COMPANION = {
  restDy: 86,
  restRotate: 30,                              // CSS deg (Figma −30)
  k1: { dx: -58, dy: -307 },                   // from C
  attach: { dx: -242, dy: -128.87 },           // from the word origin, K1 → K2 (§10.2)
  k5: { dx: -610, dy: -337 },                  // from C
  pointerK5: { dx: 147, dy: 114, box: 37.3, rotate: 92.1 },   // CSS deg (Figma −92.1)
} as const;

// Phones (≤ COMPANION.phoneMax): the companion rests at the right edge, 45° below-right of the introduction's centre
// (at least `gap` screen px below the description), its pointer on the content; from K1 to K3 the pointer turns to
// "PORTFOLIO" / the folder. In the sections below it keeps to the bottom right unless content would sit under it
// for more than `leaveArea` screen px² (a penalty on every other spot).
export const PHONE_COMPANION = { gap: 12, leaveArea: 4000 } as const;

// Suspense fallback for PortfolioTop (PortfolioPage): hero runway + intro runway. Over-reserves on phones on
// purpose; it only needs to be ≥ the real height so a Back restore isn't clamped.
export const PORTFOLIO_TOP_RESERVE =
  `calc(max(100dvh, 360px) + ${RUNWAY_VH * 100}svh + max(100dvh, 360px) + ${PORTFOLIO_RUNWAY_VH.desk * 100}svh)`;
