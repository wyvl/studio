import { useCallback, useEffect, useRef } from "react";
import { animate, useMotionValue, type AnimationPlaybackControls, type MotionValue } from "motion/react";
import { COMPANION, COMPANION_DRAG } from "../data/scroll";
import { clamp, clampToRestBand } from "../utils/choreographyMath";
import type { LightSpiritMood } from "./useLightSpiritMood";

export type CompanionDrag = {
  pinX: MotionValue<number>;   // the held / dropped spirit's centre, viewport px
  pinY: MotionValue<number>;
  blend: MotionValue<number>;  // 1 = where the scroll choreography puts it; 0 = at the pin
  fade: MotionValue<number>;   // reduced motion: the return home is a fade out and back in
  bind: (el: HTMLElement | null) => void;   // the spirit's hit area
};

const REDUCED_FADE_SEC = 0.15;

// Hold the companion and drag it anywhere (owner, 2026-12-01). While held it shows its big round eyes. On release
// (above phone width) a drop inside the 10% edge band glides into the band; it then rests fixed to the viewport, even
// while the page scrolls, and glides home COMPANION_DRAG.restMs after the release. Grabbing it again restarts that.
// Every input (mouse, pen, touch) runs on Pointer Events with pointer capture; the hit area is `touch-action: none`, so
// the browser never turns a press on the companion into a scroll (docs/designs/2026-12-02-portfolio-orbit-name-label-companion-taps.md §2a).
// A press grabs once it moves further than COMPANION_DRAG.slopPx or after holdMs; a release before either is a tap
// (onTap). `hidden` (the overlay hid: scrolled back into the hero) cancels a rest at once. Reduced motion: the settle is
// instant and the return is a fade.
export default function useCompanionDrag(
  spirit: LightSpiritMood,
  reduced: boolean,
  visibility: MotionValue<string>,
  onTap?: () => void,
): CompanionDrag {
  const pinX = useMotionValue(0);
  const pinY = useMotionValue(0);
  const blend = useMotionValue(1);
  const fade = useMotionValue(1);
  const el = useRef<HTMLElement | null>(null);
  const timers = useRef({ rest: 0 });
  const anims = useRef<AnimationPlaybackControls[]>([]);
  const { setHeld } = spirit;
  const tapRef = useRef(onTap);
  useEffect(() => {
    tapRef.current = onTap;
  }, [onTap]);

  const stopAll = useCallback(() => {
    anims.current.forEach((a) => a.stop());
    anims.current = [];
    window.clearTimeout(timers.current.rest);
  }, []);

  const goHome = useCallback(() => {
    stopAll();
    if (reduced) {
      const out = animate(fade, 0, { duration: REDUCED_FADE_SEC });
      anims.current.push(out);
      out.then(() => {
        blend.set(1);
        anims.current.push(animate(fade, 1, { duration: REDUCED_FADE_SEC }));
      });
    } else {
      anims.current.push(animate(blend, 1, { duration: COMPANION_DRAG.returnSec, ease: "easeInOut" }));
    }
  }, [reduced, stopAll, blend, fade]);

  // the overlay hid during a rest: drop the rest instantly
  useEffect(
    () =>
      visibility.on("change", (v) => {
        if (v === "hidden" && blend.get() < 1) {
          stopAll();
          blend.set(1);
          fade.set(1);
        }
      }),
    [visibility, blend, fade, stopAll],
  );

  useEffect(() => () => stopAll(), [stopAll]);

  const bind = useCallback(
    (node: HTMLElement | null) => {
      el.current = node;
    },
    [],
  );

  useEffect(() => {
    const node = el.current;
    if (!node) return;
    let grabbed = false;
    let offset = { x: 0, y: 0 };
    let size = { w: 0, h: 0 };
    let holdTimer = 0;
    let press: { id: number; x: number; y: number; slop: number } | null = null;

    const vw = () => document.documentElement.clientWidth;
    const vh = () => window.innerHeight;

    const grab = (clientX: number, clientY: number) => {
      stopAll();
      const r = node.getBoundingClientRect();
      const c = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      size = { w: r.width, h: r.height };
      offset = { x: c.x - clientX, y: c.y - clientY };
      pinX.set(c.x);
      pinY.set(c.y);
      blend.set(0);
      fade.set(1);
      grabbed = true;
      setHeld(true);
    };
    const move = (clientX: number, clientY: number) => {
      const g = COMPANION_DRAG.gutter;
      pinX.set(clamp(clientX + offset.x, g + size.w / 2, vw() - g - size.w / 2));
      pinY.set(clamp(clientY + offset.y, g + size.h / 2, vh() - g - size.h / 2));
    };
    const release = () => {
      if (!grabbed) return;
      grabbed = false;
      setHeld(false);
      const w = vw();
      if (w > COMPANION.phoneMax) {
        const to = clampToRestBand(
          { x: pinX.get(), y: pinY.get() },
          size,
          { vw: w, vh: vh(), safe: { top: 0, right: 0, left: 0 }, phone: false },
        );
        if (reduced) {
          pinX.set(to.x);
          pinY.set(to.y);
        } else {
          const t = { duration: COMPANION_DRAG.settleSec, ease: "easeOut" } as const;
          anims.current.push(animate(pinX, to.x, t), animate(pinY, to.y, t));
        }
      }
      timers.current.rest = window.setTimeout(goHome, COMPANION_DRAG.restMs);
    };
    const reset = () => {
      window.clearTimeout(holdTimer);
      press = null;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (press || !e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;
      if (e.pointerType === "mouse") e.preventDefault();   // no text selection while dragging
      const slops = COMPANION_DRAG.slopPx;
      const slop = e.pointerType === "touch" ? slops.touch : e.pointerType === "pen" ? slops.pen : slops.mouse;
      press = { id: e.pointerId, x: e.clientX, y: e.clientY, slop };
      try {
        node.setPointerCapture(e.pointerId);   // moves keep arriving even when the pointer outruns the spirit
      } catch {
        // a pointer that is already gone can't be captured; its up / cancel still arrives
      }
      const start = press;
      holdTimer = window.setTimeout(() => {
        if (press === start && !grabbed) grab(start.x, start.y);
      }, COMPANION_DRAG.holdMs);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!press || e.pointerId !== press.id) return;
      if (!grabbed) {
        if (Math.hypot(e.clientX - press.x, e.clientY - press.y) <= press.slop) return;
        window.clearTimeout(holdTimer);
        grab(press.x, press.y);
      }
      move(e.clientX, e.clientY);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!press || e.pointerId !== press.id) return;
      const wasGrabbed = grabbed;
      reset();
      if (wasGrabbed) release();
      else tapRef.current?.();
    };
    const onPointerCancel = (e: PointerEvent) => {
      if (!press || e.pointerId !== press.id) return;
      reset();
      release();
    };

    node.addEventListener("pointerdown", onPointerDown);
    node.addEventListener("pointermove", onPointerMove);
    node.addEventListener("pointerup", onPointerUp);
    node.addEventListener("pointercancel", onPointerCancel);
    node.addEventListener("lostpointercapture", onPointerCancel);
    return () => {
      window.clearTimeout(holdTimer);
      node.removeEventListener("pointerdown", onPointerDown);
      node.removeEventListener("pointermove", onPointerMove);
      node.removeEventListener("pointerup", onPointerUp);
      node.removeEventListener("pointercancel", onPointerCancel);
      node.removeEventListener("lostpointercapture", onPointerCancel);
    };
    // el is set by `bind` during commit, before this effect runs
  }, [reduced, setHeld, goHome, stopAll, pinX, pinY, blend, fade]);

  return { pinX, pinY, blend, fade, bind };
}
