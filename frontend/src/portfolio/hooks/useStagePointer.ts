import { useEffect, useSyncExternalStore, type RefObject } from "react";
import { useMotionValue, useReducedMotion, useSpring, type MotionValue } from "motion/react";
import { DRAG, POINTER_SPRING } from "../data/hero";

export type StagePointer = {
  nx: MotionValue<number>;        // smoothed, −1 (left) … +1 (right) of the viewport center
  ny: MotionValue<number>;        // smoothed, −1 (top) … +1 (bottom)
  hover: boolean;                 // parallax follows the hovering pointer (fine pointers)
  enabled: boolean;               // any parallax at all: hover, or hold & drag on touch; false under reduced motion
};

const COARSE = "(pointer: coarse)";

function subscribeCoarse(callback: () => void): () => void {
  const query = window.matchMedia(COARSE);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

const isCoarse = () => window.matchMedia(COARSE).matches;

export function useCoarsePointer(): boolean {
  return useSyncExternalStore(subscribeCoarse, isCoarse);
}

const clamp = (v: number) => Math.max(-1, Math.min(1, v));

// One smoothed pointer source for the whole hero. Values live in motion values, so pointer movement
// never re-renders React. Fine pointers drive it by hovering; touch drives it by holding and dragging
// inside `target` (a quick swipe still scrolls the page).
export default function useStagePointer(target: RefObject<HTMLElement | null>): StagePointer {
  const reduced = useReducedMotion() ?? false;
  const coarse = useCoarsePointer();
  const hover = !reduced && !coarse;
  const enabled = !reduced;

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const nx = useSpring(rawX, POINTER_SPRING);
  const ny = useSpring(rawY, POINTER_SPRING);

  useEffect(() => {
    rawX.set(0);
    rawY.set(0);
    if (!enabled) return;

    if (hover) {
      const onMove = (e: PointerEvent) => {
        const hw = window.innerWidth / 2;
        const hh = window.innerHeight / 2;
        rawX.set(clamp((e.clientX - hw) / hw));
        rawY.set(clamp((e.clientY - hh) / hh));
      };
      window.addEventListener("pointermove", onMove, { passive: true });
      return () => window.removeEventListener("pointermove", onMove);
    }

    // Touch runs on Touch Events, not Pointer Events: a touch pointer gets `pointercancel` the moment the
    // browser decides the gesture is a scroll, while touch events keep arriving and stay cancelable.
    const el = target.current;
    if (!el) return;
    let press: { id: number; x: number; y: number } | null = null;
    let grabbed = false;
    let timer = 0;

    const tracked = (list: TouchList) => (press ? Array.from(list).find((t) => t.identifier === press?.id) : undefined);
    const release = () => {
      window.clearTimeout(timer);
      press = null;
      grabbed = false;
      rawX.set(0);
      rawY.set(0);
    };
    const onStart = (e: TouchEvent) => {
      // a second finger is a pinch: hand the gesture back to the browser
      if (press || e.touches.length > 1) {
        release();
        return;
      }
      const t = e.changedTouches[0];
      press = { id: t.identifier, x: t.clientX, y: t.clientY };
      timer = window.setTimeout(() => {
        grabbed = true;
      }, DRAG.holdMs);
    };
    const onMove = (e: TouchEvent) => {
      const t = tracked(e.changedTouches);
      if (!t || !press) return;
      const dx = t.clientX - press.x;
      const dy = t.clientY - press.y;
      if (!grabbed) {
        // moved before the hold landed: it's a scroll, let the page have it
        if (Math.hypot(dx, dy) > DRAG.slopPx) release();
        return;
      }
      // the browser already owns this gesture (it started scrolling): give up the grab
      if (!e.cancelable) {
        release();
        return;
      }
      // once grabbed, the drag belongs to the stage, not the page scroll (so this listener is non-passive)
      e.preventDefault();
      rawX.set(Math.tanh(dx / (window.innerWidth * DRAG.reach)));
      rawY.set(Math.tanh(dy / (window.innerHeight * DRAG.reach)));
    };
    const onEnd = (e: TouchEvent) => {
      if (tracked(e.changedTouches)) release();
    };

    // touches keep targeting the element they started on, so the hero alone hears the whole gesture
    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchmove", onMove, { passive: false });
    el.addEventListener("touchend", onEnd, { passive: true });
    el.addEventListener("touchcancel", onEnd, { passive: true });
    return () => {
      window.clearTimeout(timer);
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("touchend", onEnd);
      el.removeEventListener("touchcancel", onEnd);
    };
  }, [enabled, hover, target, rawX, rawY]);

  return { nx, ny, hover, enabled };
}
