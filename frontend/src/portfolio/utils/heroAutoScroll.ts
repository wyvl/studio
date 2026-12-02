// Pure decisions for the hero auto-scroll (hooks/useHeroAutoScroll.ts,
// docs/designs/2026-12-02-portfolio-hero-auto-scroll.md). No DOM reads or writes here.
import { AUTO_SCROLL, TYPING } from "../data/scroll";

export type Intent = "down" | "up" | null;

// Where the tween lands: the headline's top sits landBiasPx past the typing trigger line. The headline is still
// unpinned there (the trigger line is below SEQ_FIT.pinTop), so its document top is constant.
export function autoScrollTarget(headlineDocTop: number, vh: number, maxScroll: number): number {
  return Math.min(maxScroll, headlineDocTop - TYPING.triggerLine * vh + AUTO_SCROLL.landBiasPx);
}

// Share of the tween's time spent between start and the runway's end (p = 1). Proportional to distance keeps the speed
// continuous; the floor gives the dock and the companion's relocation enough time.
export function runwayShare(start: number, runwayEnd: number, target: number): number {
  const d1 = Math.max(0, runwayEnd - start);
  const d2 = Math.max(0, target - runwayEnd);
  if (d1 + d2 <= 0) return 1;
  const share = Math.max(AUTO_SCROLL.runwayShareMin, d1 / (d1 + d2));
  return Math.min(0.99, Math.max(0.01, share));
}

// Pinch-zoom (ctrlKey) and mostly horizontal wheels are not scroll intent.
export function wheelIntent(e: { deltaX: number; deltaY: number; ctrlKey: boolean }): Intent {
  if (e.ctrlKey || e.deltaY === 0 || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return null;
  return e.deltaY > 0 ? "down" : "up";
}

const EDITABLE = "input, textarea, select, [contenteditable]:not([contenteditable='false'])";
// Space activates these, so it isn't a scroll there.
const SPACE_CONTROL = "button, a[href], summary, [role='button'], [role='link'], [role='checkbox'], [role='switch'], [role='menuitem'], [role='tab']";

type Matchable = { closest?: (selector: string) => unknown };
const within = (target: EventTarget | null, selector: string) =>
  !!target && typeof (target as Matchable).closest === "function" && !!(target as Matchable).closest!(selector);

// A scroll key's direction. End is deliberately not a trigger: it means "go to the bottom".
export function keyIntent(e: {
  key: string; shiftKey: boolean; altKey: boolean; ctrlKey: boolean; metaKey: boolean; target: EventTarget | null;
}): Intent {
  if (e.altKey || e.ctrlKey || e.metaKey) return null;
  if (within(e.target, EDITABLE)) return null;
  switch (e.key) {
    case " ":
      if (within(e.target, SPACE_CONTROL)) return null;
      return e.shiftKey ? "up" : "down";
    case "PageDown":
    case "ArrowDown":
      return e.shiftKey ? null : "down";
    case "PageUp":
    case "ArrowUp":
    case "Home":
      return e.shiftKey ? null : "up";
    default:
      return null;
  }
}

// The page moved away from what the tween last wrote: someone else scrolled (scrollbar, dock, hash, find-in-page).
export function isExternalScroll(actual: number, lastWritten: number): boolean {
  return Math.abs(actual - lastWritten) > AUTO_SCROLL.externalTolPx;
}
