import { useCallback, useEffect, useMemo, useRef } from "react";
import {
  animate, useMotionValue, useReducedMotion, useSpring, useTransform, type AnimationPlaybackControls, type MotionValue,
} from "motion/react";
import { BLINK, EXPRESSION_TIMING, EXPRESSIONS, LOOKING, MOOD_SPRING, SLEEP } from "../data/hero";

export type Expression = "neutral" | "looking" | "happy" | "asleep" | "held";
export type EyeScale = { sx: MotionValue<number>; sy: MotionValue<number>; dx: MotionValue<number> };

export type LightSpiritMood = {
  eyes: readonly [EyeScale, EyeScale];          // per-eye scale for the expression (springs), [left, right]
  body: { sx: MotionValue<number>; sy: MotionValue<number> };   // the body squash (asleep: wider and shorter)
  blink: MotionValue<number>;                   // eye scaleY for blinking, composed with the expression
  expression: MotionValue<Expression>;
  engage: () => void;                           // dock hover / focus / click → brief squint
  notePointer: (speed: number, distance: number) => void;   // px/s, px from the spirit; also counts as activity
  noteGaze: (ux: number) => void;               // the gaze direction's x (−1 … 1): picks the eye that grows
  noteActivity: () => void;                     // scroll / key / touch / press: wakes the spirit
  setHeld: (held: boolean) => void;             // the companion is being held (dragged)
};

// The light spirit's expressions (docs/designs/2026-12-01-portfolio-folder-open-sound-character-orbit-game.md).
// Priority, high → low: held, happy (after engage / a drop), asleep, looking (the pointer moved recently), neutral.
// Asleep: after SLEEP.idleMs with no activity it rolls SLEEP.chance every idleMs; any activity wakes it, and it
// wakes on its own after SLEEP.maxMs.
// Lives in RedesignTop so the dock, the hero and the companion share one mood source without a global store.
// Reduced motion: only neutral and held, set instantly; no sleep, no breathing, no blinks.
export default function useLightSpiritMood(): LightSpiritMood {
  const reduced = useReducedMotion() ?? false;
  const tlsx = useMotionValue(1);
  const tlsy = useMotionValue(1);
  const trsx = useMotionValue(1);
  const trsy = useMotionValue(1);
  const tbsx = useMotionValue(1);
  const tbsy = useMotionValue(1);
  const tldx = useMotionValue(0);
  const trdx = useMotionValue(0);
  const targets = useMemo(
    () => ({
      l: { sx: tlsx, sy: tlsy, dx: tldx },
      r: { sx: trsx, sy: trsy, dx: trdx },
      body: { sx: tbsx, sy: tbsy },
    }),
    [tlsx, tlsy, trsx, trsy, tbsx, tbsy, tldx, trdx],
  );
  const lsx = useSpring(targets.l.sx, MOOD_SPRING);
  const lsy = useSpring(targets.l.sy, MOOD_SPRING);
  const rsx = useSpring(targets.r.sx, MOOD_SPRING);
  const rsy = useSpring(targets.r.sy, MOOD_SPRING);
  const ldx = useSpring(targets.l.dx, MOOD_SPRING);
  const rdx = useSpring(targets.r.dx, MOOD_SPRING);
  const bodySx = useSpring(targets.body.sx, MOOD_SPRING);
  const bodySyBase = useSpring(targets.body.sy, MOOD_SPRING);
  const breathe = useMotionValue(1);
  const bodySy = useTransform(() => bodySyBase.get() * breathe.get());
  const blink = useMotionValue(1);
  const expression = useMotionValue<Expression>("neutral");
  const springs = useRef([lsx, lsy, rsx, rsy, bodySx, bodySyBase, ldx, rdx]).current;
  const state = useRef({
    happyUntil: 0,
    lookingUntil: 0,
    lead: 0 as -1 | 0 | 1,       // −1 left eye leads, 1 right, 0 none
    lastActivityAt: 0,
    nextRollAt: 0,
    asleep: false,
    asleepAt: 0,
    held: false,
  });

  const apply = useCallback(
    (next: Expression) => {
      const s = state.current;
      const base = next === "looking" ? EXPRESSIONS.neutral : EXPRESSIONS[next];
      let l: { sx: number; sy: number; dx?: number } = base.l;
      let r: { sx: number; sy: number; dx?: number } = base.r;
      if (next === "looking" && s.lead !== 0) {
        l = s.lead < 0 ? LOOKING.lead : LOOKING.trail;
        r = s.lead > 0 ? LOOKING.lead : LOOKING.trail;
      }
      targets.l.sx.set(l.sx);
      targets.l.sy.set(l.sy);
      targets.r.sx.set(r.sx);
      targets.r.sy.set(r.sy);
      targets.l.dx.set(l.dx ?? 0);
      targets.r.dx.set(r.dx ?? 0);
      targets.body.sx.set(base.body.sx);
      targets.body.sy.set(base.body.sy);
      // reduced motion: no springing, the values land at once
      const values = [l.sx, l.sy, r.sx, r.sy, base.body.sx, base.body.sy, l.dx ?? 0, r.dx ?? 0];
      if (reduced) springs.forEach((sp, i) => sp.jump(values[i]));
      if (expression.get() !== next) expression.set(next);
    },
    [reduced, targets, springs, expression],
  );

  const update = useCallback(() => {
    const s = state.current;
    const now = performance.now();
    if (reduced) {
      apply(s.held ? "held" : "neutral");
      return;
    }
    if (!s.held && !s.asleep && now - s.lastActivityAt >= SLEEP.idleMs && now >= s.nextRollAt) {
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
    if (s.held) apply("held");
    else if (now < s.happyUntil) apply("happy");
    else if (s.asleep) apply("asleep");
    else if (now < s.lookingUntil && s.lead !== 0) apply("looking");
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

  // Random blinks every 3.5–6s, sometimes a double blink; none while asleep or held.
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
        const e = expression.get();
        if (!document.hidden && e !== "asleep" && e !== "held") {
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
    // speed and distance stay in the type for callers; the looking expression needs only the direction (noteGaze)
    () => {
      noteActivity();
      state.current.lookingUntil = performance.now() + EXPRESSION_TIMING.lookingHoldMs;
      update();
    },
    [update, noteActivity],
  );

  const noteGaze = useCallback(
    (ux: number) => {
      const dz = EXPRESSION_TIMING.lookingDeadZone;
      state.current.lead = ux > dz ? 1 : ux < -dz ? -1 : 0;
    },
    [],
  );

  const setHeld = useCallback(
    (held: boolean) => {
      const s = state.current;
      s.held = held;
      noteActivity();
      if (!held) s.happyUntil = performance.now() + EXPRESSION_TIMING.releaseHappyMs;
      update();
    },
    [update, noteActivity],
  );

  return useMemo(
    () => ({
      eyes: [{ sx: lsx, sy: lsy, dx: ldx }, { sx: rsx, sy: rsy, dx: rdx }] as const,
      body: { sx: bodySx, sy: bodySy },
      blink,
      expression,
      engage,
      notePointer,
      noteGaze,
      noteActivity,
      setHeld,
    }),
    [lsx, lsy, rsx, rsy, ldx, rdx, bodySx, bodySy, blink, expression, engage, notePointer, noteGaze, noteActivity, setHeld],
  );
}
