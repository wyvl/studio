import { useEffect, useSyncExternalStore } from "react";
import { useMotionValue } from "motion/react";
import { ACTIONABLE, CURSOR_LABEL_ATTR, DEFAULT_CURSOR_LABEL, SOUND_HINT_LABEL } from "../data/cursor";
import { isSoundEnabled, isSoundUnlocked } from "../utils/sound";

// The YOU cursor replaces the system cursor only for a hovering fine pointer, and never in forced colors.
const FINE = "(hover: hover) and (pointer: fine)";
const FORCED = "(forced-colors: active)";

function subscribe(callback: () => void): () => void {
  const queries = [window.matchMedia(FINE), window.matchMedia(FORCED)];
  queries.forEach((q) => q.addEventListener("change", callback));
  return () => queries.forEach((q) => q.removeEventListener("change", callback));
}

const canShow = () => window.matchMedia(FINE).matches && !window.matchMedia(FORCED).matches;

export function useYouCursorEnabled(): boolean {
  return useSyncExternalStore(subscribe, canShow);
}

// The arrow box's top-left follows the real pointer 1:1 (minus the arrow's hotspot), with no spring; UserCursor writes
// each change to the DOM synchronously, so it isn't a frame behind.
// It shows only while a mouse is over the page: hidden before the first move, and hidden in place when the pointer
// leaves the window, the window loses focus, the tab is hidden or a touch/pen takes over; the next mouse move places
// it first, then shows it (docs/designs/2026-12-01-portfolio-cursor-dock-hover-satellite-reveal.md §6).
// Over an actionable element `hovering` is 1 and `label` is its data-cursor-label (or "YOU") (§1).
// Until the first click / key press (while sound is on) the resting label is SOUND_HINT_LABEL instead of "YOU".
export default function useYouCursor(hotspot: { x: number; y: number }) {
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const visible = useMotionValue(0);
  const hovering = useMotionValue(0);
  const label = useMotionValue<string>(isSoundEnabled() && !isSoundUnlocked() ? SOUND_HINT_LABEL : DEFAULT_CURSOR_LABEL);

  useEffect(() => {
    let resting = label.get() === SOUND_HINT_LABEL ? SOUND_HINT_LABEL : DEFAULT_CURSOR_LABEL;
    const hide = () => visible.set(0);
    // the first gesture unlocks audio (useSoundUnlock): the hint has done its job
    const onGesture = () => {
      if (resting === DEFAULT_CURSOR_LABEL) return;
      resting = DEFAULT_CURSOR_LABEL;
      if (label.get() === SOUND_HINT_LABEL) label.set(DEFAULT_CURSOR_LABEL);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      x.set(e.clientX - hotspot.x);
      y.set(e.clientY - hotspot.y);
      visible.set(1);
    };
    // pointerrawupdate (Chromium) fires as soon as the OS reports a move, before the frame-aligned pointermove
    const moveEvent = "onpointerrawupdate" in window ? "pointerrawupdate" : "pointermove";
    const onOut = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.relatedTarget === null) hide();
    };
    const onDown = (e: PointerEvent) => {
      onGesture();
      if (e.pointerType !== "mouse") hide();
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") hide();
    };
    const onOver = (e: PointerEvent) => {
      const target = e.target instanceof Element ? e.target.closest(ACTIONABLE) : null;
      hovering.set(target ? 1 : 0);
      label.set(target?.getAttribute(CURSOR_LABEL_ATTR) || resting);
    };

    window.addEventListener(moveEvent, onMove as EventListener, { passive: true });
    document.addEventListener("pointerout", onOut, { passive: true });
    document.addEventListener("pointerdown", onDown, { passive: true });
    document.addEventListener("pointerover", onOver, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("keydown", onGesture, { capture: true, passive: true });
    window.addEventListener("blur", hide);
    return () => {
      document.removeEventListener("keydown", onGesture, true);
      window.removeEventListener(moveEvent, onMove as EventListener);
      document.removeEventListener("pointerout", onOut);
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", hide);
    };
  }, [hotspot, x, y, visible, hovering, label]);

  return { x, y, visible, hovering, label };
}
