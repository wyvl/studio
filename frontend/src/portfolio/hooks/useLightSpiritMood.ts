import { useCallback, useEffect, useMemo, useRef } from "react";
import {
  animate, useMotionValue, useReducedMotion, useSpring, useTransform, type AnimationPlaybackControls, type MotionValue,
} from "motion/react";
import {
  BLINK, EXPRESSION_TIMING, EXPRESSIONS, MOOD_SPRING, REACTION_ORDER, REACTIONS, SLEEP, TAP,
  type BodyPose, type ReactionFrame, type ReactionId,
} from "../data/hero";

export type Expression = "neutral" | "happy" | "asleep" | "held" | "reacting";
export type EyeScale = { sx: MotionValue<number>; sy: MotionValue<number>; dx: MotionValue<number> };

export type LightSpiritMood = {
  eyes: readonly [EyeScale, EyeScale];          // per-eye scale for the expression (springs), [left, right]
  body: {
    sx: MotionValue<number>;                    // the body squash (asleep: wider and shorter; reactions)
    sy: MotionValue<number>;
    x: MotionValue<number>;                     // reaction offset, SPIRIT_BOX px
    y: MotionValue<number>;
    rotate: MotionValue<number>;                // reaction tilt, degrees
  };
  gaze: { x: MotionValue<number>; y: MotionValue<number> };   // reaction gaze, in units of max travel
  reaction: MotionValue<ReactionId | null>;
  blink: MotionValue<number>;                   // eye scaleY for blinking, composed with the expression
  expression: MotionValue<Expression>;
  engage: () => void;                           // dock hover / focus / click → brief squint
  notePointer: (speed: number, distance: number) => void;   // px/s, px from the spirit; also counts as activity
  noteActivity: () => void;                     // scroll / key / touch / press: wakes the spirit
  setHeld: (held: boolean) => void;             // the companion is being held (dragged)
  tap: () => ReactionId | null;                 // the companion was tapped: what it played, or null (ignored)
};

// Reaction channels: the layer multiplied (eye / body scales) or added (body offsets, gaze) on top of the expression.
type Channel = "lsx" | "lsy" | "rsx" | "rsy" | "bsx" | "bsy" | "bx" | "by" | "brot" | "gx" | "gy";
const CHANNEL_DEFAULT: Record<Channel, number> = {
  lsx: 1, lsy: 1, rsx: 1, rsy: 1, bsx: 1, bsy: 1, bx: 0, by: 0, brot: 0, gx: 0, gy: 0,
};
const BODY_KEY: Partial<Record<Channel, keyof BodyPose>> = { bsx: "sx", bsy: "sy", bx: "x", by: "y", brot: "rotate" };
function channelValue(f: ReactionFrame, c: Channel): number {
  const body = BODY_KEY[c];
  const v =
    c === "lsx" ? f.l?.sx : c === "lsy" ? f.l?.sy : c === "rsx" ? f.r?.sx : c === "rsy" ? f.r?.sy :
    c === "gx" ? f.gaze?.[0] : c === "gy" ? f.gaze?.[1] : body ? f.body?.[body] : undefined;
  return v ?? CHANNEL_DEFAULT[c];
}

// Where a channel eases to when a grab cancels a reaction: its default, except that rotate goes to the nearest whole
// turn (a spin grabbed at 300° finishes the last 60° instead of unwinding), then snaps to 0.
function cancelTarget(c: Channel, v: number): number {
  return c === "brot" ? Math.round(v / 360) * 360 : CHANNEL_DEFAULT[c];
}

// The light spirit's expressions (docs/designs/2026-12-01-portfolio-folder-open-sound-character-orbit-game.md).
// Priority, high → low: held, reacting (a tap on the companion: REACTIONS, keyframed on its own layer while the
// expression underneath relaxes to neutral), happy (after engage / a drop), asleep, neutral. The eyes keep their sizes while
// following the pointer; only the glance reaction makes one bigger than the other (owner, 2026-12-02).
// Asleep: after SLEEP.idleMs with no activity it rolls SLEEP.chance every idleMs; any activity wakes it, and it
// wakes on its own after SLEEP.maxMs.
// Lives in PortfolioTop so the dock, the hero and the companion share one mood source without a global store.
// Reduced motion: only neutral and held, set instantly; no sleep, no breathing, no blinks; a tap is a brief squint.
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
  const lsxBase = useSpring(targets.l.sx, MOOD_SPRING);
  const lsyBase = useSpring(targets.l.sy, MOOD_SPRING);
  const rsxBase = useSpring(targets.r.sx, MOOD_SPRING);
  const rsyBase = useSpring(targets.r.sy, MOOD_SPRING);
  const ldx = useSpring(targets.l.dx, MOOD_SPRING);
  const rdx = useSpring(targets.r.dx, MOOD_SPRING);
  const bodySxBase = useSpring(targets.body.sx, MOOD_SPRING);
  const bodySyBase = useSpring(targets.body.sy, MOOD_SPRING);
  const breathe = useMotionValue(1);
  // the reaction layer (§2c.4): keyframed directly, no springs
  const ch: Record<Channel, MotionValue<number>> = {
    lsx: useMotionValue(1), lsy: useMotionValue(1), rsx: useMotionValue(1), rsy: useMotionValue(1),
    bsx: useMotionValue(1), bsy: useMotionValue(1), bx: useMotionValue(0), by: useMotionValue(0),
    brot: useMotionValue(0), gx: useMotionValue(0), gy: useMotionValue(0),
  };
  const channels = useRef(ch).current;
  const lsx = useTransform(() => lsxBase.get() * channels.lsx.get());
  const lsy = useTransform(() => lsyBase.get() * channels.lsy.get());
  const rsx = useTransform(() => rsxBase.get() * channels.rsx.get());
  const rsy = useTransform(() => rsyBase.get() * channels.rsy.get());
  const bodySx = useTransform(() => bodySxBase.get() * channels.bsx.get());
  const bodySy = useTransform(() => bodySyBase.get() * breathe.get() * channels.bsy.get());
  const reaction = useMotionValue<ReactionId | null>(null);
  const reactAnims = useRef<AnimationPlaybackControls[]>([]);
  const blink = useMotionValue(1);
  const expression = useMotionValue<Expression>("neutral");
  const springs = useRef([lsxBase, lsyBase, rsxBase, rsyBase, bodySxBase, bodySyBase, ldx, rdx]).current;
  const state = useRef({
    happyUntil: 0,
    lastActivityAt: 0,
    nextRollAt: 0,
    asleep: false,
    asleepAt: 0,
    held: false,
    reactingUntil: 0,
    nextReaction: 0,
  });

  const apply = useCallback(
    (next: Exclude<Expression, "reacting">) => {
      const base = EXPRESSIONS[next];
      const l: { sx: number; sy: number; dx?: number } = base.l;
      const r: { sx: number; sy: number; dx?: number } = base.r;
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
    const reacting = now < s.reactingUntil;
    if (!s.held && !s.asleep && !reacting && now - s.lastActivityAt >= SLEEP.idleMs && now >= s.nextRollAt) {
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
    else if (reacting) {
      // the reaction layer has the shape; the base expression (set to neutral by play) is left alone
      if (expression.get() !== "reacting") expression.set("reacting");
    } else if (now < s.happyUntil) apply("happy");
    else if (s.asleep) apply("asleep");
    else apply("neutral");
  }, [reduced, apply, expression]);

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
        if (!document.hidden && e !== "asleep" && e !== "held" && e !== "reacting") {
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

  const stopReaction = useCallback(() => {
    reactAnims.current.forEach((a) => a.stop());
    reactAnims.current = [];
  }, []);

  const endReaction = useCallback(() => {
    channels.brot.set(channels.brot.get() % 360);   // a spin ends a whole turn round: same look, back to 0
    reaction.set(null);
    state.current.reactingUntil = 0;
    update();
  }, [reaction, update, channels]);

  const play = useCallback(
    (id: ReactionId) => {
      const { sec, frames } = REACTIONS[id];
      stopReaction();
      const s = state.current;
      s.reactingUntil = performance.now() + sec * 1000;
      reaction.set(id);
      apply("neutral");   // the base relaxes underneath; update() then keeps it there while reacting
      expression.set("reacting");
      const times = frames.map((f) => f.at);
      const anims = (Object.keys(channels) as Channel[]).map((c) =>
        animate(channels[c], frames.map((f) => channelValue(f, c)), { duration: sec, times, ease: "easeInOut" }),
      );
      reactAnims.current = anims;
      Promise.all(anims).then(() => {
        if (reactAnims.current === anims) {
          reactAnims.current = [];
          endReaction();
        }
      });
    },
    [stopReaction, reaction, apply, expression, channels, endReaction],
  );

  const tap = useCallback((): ReactionId | null => {
    noteActivity();   // wakes it if asleep
    if (reduced) {
      engage();
      return null;
    }
    const s = state.current;
    if (performance.now() < s.reactingUntil || s.held) return null;   // mid-reaction: ignored, so mashing doesn't stutter
    const id = REACTION_ORDER[s.nextReaction % REACTION_ORDER.length];
    s.nextReaction = (s.nextReaction + 1) % REACTION_ORDER.length;
    play(id);
    return id;
  }, [noteActivity, reduced, engage, play]);

  const setHeld = useCallback(
    (held: boolean) => {
      const s = state.current;
      if (held && reaction.get()) {
        // grabbed mid-reaction: ease the reaction layer out and let held take over
        stopReaction();
        (Object.keys(channels) as Channel[]).forEach((c) =>
          reactAnims.current.push(animate(channels[c], cancelTarget(c, channels[c].get()), { duration: TAP.cancelSec })),
        );
        const cancel = reactAnims.current;
        Promise.all(cancel).then(() => {
          if (reactAnims.current === cancel) channels.brot.set(channels.brot.get() % 360);
        });
        reaction.set(null);
        s.reactingUntil = 0;
      }
      s.held = held;
      noteActivity();
      if (!held) s.happyUntil = performance.now() + EXPRESSION_TIMING.releaseHappyMs;
      update();
    },
    [update, noteActivity, reaction, stopReaction, channels],
  );

  useEffect(() => stopReaction, [stopReaction]);

  return useMemo(
    () => ({
      eyes: [{ sx: lsx, sy: lsy, dx: ldx }, { sx: rsx, sy: rsy, dx: rdx }] as const,
      body: { sx: bodySx, sy: bodySy, x: channels.bx, y: channels.by, rotate: channels.brot },
      gaze: { x: channels.gx, y: channels.gy },
      reaction,
      blink,
      expression,
      engage,
      notePointer,
      noteActivity,
      setHeld,
      tap,
    }),
    [
      lsx, lsy, rsx, rsy, ldx, rdx, bodySx, bodySy, channels, reaction, blink, expression, engage, notePointer,
      noteActivity, setHeld, tap,
    ],
  );
}
