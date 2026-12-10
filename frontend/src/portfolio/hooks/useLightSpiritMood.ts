import { useCallback, useEffect, useMemo, useRef } from "react";
import {
  animate, useMotionValue, useReducedMotion, useSpring, useTransform, type AnimationPlaybackControls, type MotionValue,
} from "motion/react";
import { BLINK, EXPRESSION_TIMING, EXPRESSIONS, MOOD_SPRING, SLEEP } from "../data/hero";

export type Expression = "neutral" | "happy" | "asleep";
export type EyeScale = { sx: MotionValue<number>; sy: MotionValue<number> };

export type LightSpiritMood = {
  eyes: readonly [EyeScale, EyeScale];          // per-eye scale for the expression (springs), [left, right]
  body: { sx: MotionValue<number>; sy: MotionValue<number> };   // the body squash (asleep: wider and shorter)
  blink: MotionValue<number>;                   // eye scaleY for blinking, composed with the expression
  expression: MotionValue<Expression>;
  engage: () => void;                           // dock hover / focus / click → brief squint
  notePointer: (speed: number, distance: number) => void;   // px/s, px from the spirit; also counts as activity
  noteActivity: () => void;                     // scroll / key / touch / press: wakes the spirit
};

// The hero spirit's expressions (docs/designs/2026-12-01-portfolio-folder-open-sound-character-orbit-game.md).
// Priority, high → low: happy (after engage), asleep, neutral. The eyes keep their sizes while following the pointer.
// Asleep: after SLEEP.idleMs with no activity it rolls SLEEP.chance every idleMs; any activity wakes it, and it
// wakes on its own after SLEEP.maxMs.
// The companion has its own mood, reactions and hold in the orb-companion package
// (docs/designs/2026-12-07-portfolio-companion-orb-companion-package.md); the dock's engage squints both.
// Reduced motion: only neutral, set instantly; no sleep, no breathing, no blinks.
export default function useLightSpiritMood(): LightSpiritMood {
  const reduced = useReducedMotion() ?? false;
  const tlsx = useMotionValue(1);
  const tlsy = useMotionValue(1);
  const trsx = useMotionValue(1);
  const trsy = useMotionValue(1);
  const tbsx = useMotionValue(1);
  const tbsy = useMotionValue(1);
  const targets = useMemo(
    () => ({ l: { sx: tlsx, sy: tlsy }, r: { sx: trsx, sy: trsy }, body: { sx: tbsx, sy: tbsy } }),
    [tlsx, tlsy, trsx, trsy, tbsx, tbsy],
  );
  const lsx = useSpring(targets.l.sx, MOOD_SPRING);
  const lsy = useSpring(targets.l.sy, MOOD_SPRING);
  const rsx = useSpring(targets.r.sx, MOOD_SPRING);
  const rsy = useSpring(targets.r.sy, MOOD_SPRING);
  const bodySx = useSpring(targets.body.sx, MOOD_SPRING);
  const bodySyBase = useSpring(targets.body.sy, MOOD_SPRING);
  const breathe = useMotionValue(1);
  const bodySy = useTransform(() => bodySyBase.get() * breathe.get());
  const blink = useMotionValue(1);
  const expression = useMotionValue<Expression>("neutral");
  const springs = useRef([lsx, lsy, rsx, rsy, bodySx, bodySyBase]).current;
  const state = useRef({ happyUntil: 0, lastActivityAt: 0, nextRollAt: 0, asleep: false, asleepAt: 0 });

  const apply = useCallback(
    (next: Expression) => {
      const base = EXPRESSIONS[next];
      targets.l.sx.set(base.l.sx);
      targets.l.sy.set(base.l.sy);
      targets.r.sx.set(base.r.sx);
      targets.r.sy.set(base.r.sy);
      targets.body.sx.set(base.body.sx);
      targets.body.sy.set(base.body.sy);
      // reduced motion: no springing, the values land at once
      const values = [base.l.sx, base.l.sy, base.r.sx, base.r.sy, base.body.sx, base.body.sy];
      if (reduced) springs.forEach((sp, i) => sp.jump(values[i]));
      if (expression.get() !== next) expression.set(next);
    },
    [reduced, targets, springs, expression],
  );

  const update = useCallback(() => {
    const s = state.current;
    const now = performance.now();
    if (reduced) {
      apply("neutral");
      return;
    }
    if (!s.asleep && now - s.lastActivityAt >= SLEEP.idleMs && now >= s.nextRollAt) {
      s.nextRollAt = now + SLEEP.idleMs;
      if (Math.random() < SLEEP.chance) {
        s.asleep = true;
        s.asleepAt = now;
      }
    }
    // a short nap: wake on its own after maxMs (LightSpirit then glances around), and start the idle count again
    if (s.asleep && now - s.asleepAt >= SLEEP.maxMs) {
      s.asleep = false;
      s.lastActivityAt = now;
      s.nextRollAt = now + SLEEP.idleMs;
    }
    if (now < s.happyUntil) apply("happy");
    else if (s.asleep) apply("asleep");
    else apply("neutral");
  }, [reduced, apply]);

  const noteActivity = useCallback(() => {
    const s = state.current;
    const now = performance.now();
    s.lastActivityAt = now;
    s.nextRollAt = now + SLEEP.idleMs;
    if (s.asleep) {
      s.asleep = false;
      update();
    }
  }, [update]);

  // Expressions expire on their own (and the sleep roll is due), so re-evaluate a few times a second.
  useEffect(() => {
    const now = performance.now();
    state.current.lastActivityAt = now;
    state.current.nextRollAt = now + SLEEP.idleMs;
    update();
    const id = window.setInterval(update, 200);
    return () => window.clearInterval(id);
  }, [update]);

  // Activity anywhere wakes it (pointer moves come through notePointer too).
  useEffect(() => {
    const opts = { passive: true, capture: true } as const;
    const events = ["scroll", "keydown", "pointerdown", "pointermove", "touchstart", "wheel"] as const;
    events.forEach((e) => window.addEventListener(e, noteActivity, opts));
    return () => events.forEach((e) => window.removeEventListener(e, noteActivity, opts));
  }, [noteActivity]);

  // Asleep: breathe slowly (the height ± amp); awake, settle back.
  useEffect(() => {
    let anim: AnimationPlaybackControls | null = null;
    const unsub = expression.on("change", (e) => {
      anim?.stop();
      if (e === "asleep" && !reduced) {
        const { amp, periodSec } = SLEEP.breathe;
        anim = animate(breathe, [1, 1 - amp, 1], { duration: periodSec, ease: "easeInOut", repeat: Infinity });
      } else {
        anim = animate(breathe, 1, { duration: SLEEP.wakeSec });
      }
    });
    return () => {
      unsub();
      anim?.stop();
    };
  }, [expression, breathe, reduced]);

  // Random blinks every 3.5–6s, sometimes a double blink; none while asleep.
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
        if (!document.hidden && expression.get() !== "asleep") {
          once();
          if (Math.random() < BLINK.doubleChance) window.setTimeout(once, BLINK.durationMs + BLINK.doubleGapMs);
        }
        schedule();
      }, BLINK.minMs + Math.random() * (BLINK.maxMs - BLINK.minMs));
    };
    schedule();
    return () => window.clearTimeout(timer);
  }, [reduced, blink, expression]);

  const engage = useCallback(() => {
    noteActivity();
    state.current.happyUntil = performance.now() + EXPRESSION_TIMING.happyMs;
    update();
  }, [update, noteActivity]);

  const notePointer = useCallback(
    // speed and distance stay in the type for callers; a pointer move only counts as activity now
    () => noteActivity(),
    [noteActivity],
  );

  return useMemo(
    () => ({
      eyes: [{ sx: lsx, sy: lsy }, { sx: rsx, sy: rsy }] as const,
      body: { sx: bodySx, sy: bodySy },
      blink,
      expression,
      engage,
      notePointer,
      noteActivity,
    }),
    [lsx, lsy, rsx, rsy, bodySx, bodySy, blink, expression, engage, notePointer, noteActivity],
  );
}
