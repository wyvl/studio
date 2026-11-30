import { useCallback, useEffect, useMemo, useRef } from "react";
import { animate, useMotionValue, useReducedMotion, useSpring, type MotionValue } from "motion/react";
import { BLINK, MOOD_SCALE, MOOD_SPRING, MOOD_TIMING } from "../data/hero";

export type LightSpiritMood = {
  mood: MotionValue<number>;    // eye scaleY for the current expression (spring)
  blink: MotionValue<number>;   // eye scaleY for blinking, composed with mood
  engage: () => void;           // dock hover / focus / click → brief squint
  notePointer: (speed: number, distance: number) => void;   // px/s, px from the spirit
};

// Expression priority, high → low: happy (after engage), alert (fast or close pointer), idle, neutral.
// Lives in PortfolioPage so the dock and the hero share it without a global store.
export default function useLightSpiritMood(): LightSpiritMood {
  const reduced = useReducedMotion() ?? false;
  const target = useMotionValue<number>(MOOD_SCALE.neutral);
  const mood = useSpring(target, MOOD_SPRING);
  const blink = useMotionValue(1);
  const state = useRef({ happyUntil: 0, alertUntil: 0, lastMoveAt: 0 });

  const update = useCallback(() => {
    if (reduced) {
      target.set(MOOD_SCALE.neutral);
      return;
    }
    const now = performance.now();
    const s = state.current;
    if (now < s.happyUntil) target.set(MOOD_SCALE.happy);
    else if (now < s.alertUntil) target.set(MOOD_SCALE.alert);
    else if (now - s.lastMoveAt > MOOD_TIMING.idleMs) target.set(MOOD_SCALE.idle);
    else target.set(MOOD_SCALE.neutral);
  }, [reduced, target]);

  // Expressions expire on their own, so re-evaluate a few times a second.
  useEffect(() => {
    state.current.lastMoveAt = performance.now();
    update();
    const id = window.setInterval(update, 200);
    return () => window.clearInterval(id);
  }, [update]);

  // Random blinks every 3.5–6s, sometimes a double blink.
  useEffect(() => {
    if (reduced) {
      blink.set(1);
      return;
    }
    let timer = 0;
    const once = () =>
      animate(blink, [1, BLINK.closed, 1], { duration: BLINK.durationMs / 1000, ease: "easeInOut" });
    const schedule = () => {
      timer = window.setTimeout(() => {
        if (!document.hidden) {
          once();
          if (Math.random() < BLINK.doubleChance) window.setTimeout(once, BLINK.durationMs + BLINK.doubleGapMs);
        }
        schedule();
      }, BLINK.minMs + Math.random() * (BLINK.maxMs - BLINK.minMs));
    };
    schedule();
    return () => window.clearTimeout(timer);
  }, [reduced, blink]);

  const engage = useCallback(() => {
    state.current.happyUntil = performance.now() + MOOD_TIMING.happyMs;
    update();
  }, [update]);

  const notePointer = useCallback(
    (speed: number, distance: number) => {
      const now = performance.now();
      state.current.lastMoveAt = now;
      if (speed > MOOD_TIMING.alertSpeed || distance < MOOD_TIMING.alertDistance) {
        state.current.alertUntil = now + MOOD_TIMING.alertMs;
      }
      update();
    },
    [update],
  );

  return useMemo(() => ({ mood, blink, engage, notePointer }), [mood, blink, engage, notePointer]);
}
