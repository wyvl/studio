// YOU cursor labels and click feedback on the portfolio (docs/designs/2026-12-01-portfolio-cursor-dock-hover-satellite-reveal.md).

// What counts as actionable for the hover label and the click bob. Hidden cards (pointer-events: none) never match.
export const ACTIONABLE = 'a[href], button:not(:disabled), [role="button"], [data-cursor-label]';
export const CURSOR_LABEL_ATTR = "data-cursor-label";
export const DEFAULT_CURSOR_LABEL = "YOU";
// Before the visitor's first click / tap / key (the gesture that unlocks audio), the YOU pill reads this instead of
// "YOU" (only while sound is on; owner, 2026-12-01).
export const SOUND_HINT_LABEL = "Tap for sound";
export const FOLDER_CARD_LABEL = "Check this out";
export const DEMO_LINK_LABEL = "Open Live Demo";
export const HOLD_CURSOR_LABEL = "Hold & drag";

// The pill over an actionable element keeps its colour and grows (owner, 2026-12-01), scaled from its top-left so it
// stays clear of the arrow.
export const YOU_HOVER_PILL = { scale: 1.2, duration: 0.18, textFadeMs: 80 } as const;

// Click on a non-actionable spot: a soft radial glow (white in night, light blue in day; owner, 2026-12-01).
export const CLICK_GLOW = {
  size: 260,
  durationMs: 700,
  reducedMs: 300,
  peakOpacity: 0.55,
  maxLive: 4,
  night: "radial-gradient(closest-side, rgb(255 255 255 / 0.6), rgb(255 255 255 / 0))",
  day: "radial-gradient(closest-side, rgb(150 200 255 / 0.6), rgb(150 200 255 / 0))",   // light blue, tunable
} as const;

// Click on an actionable item: it moves up and back to its place, ease-in-out. Applied to its [data-bob] child if any.
export const BOB = { px: 6, durationMs: 320 } as const;
