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
// Mouse / pen: pointer events, followed on the window while held. Touch: hold COMPANION_DRAG.holdMs to grab (moving further than slopPx
// first is a scroll and goes to the page), then the drag doesn't scroll. `hidden` (the overlay hid: scrolled back into
// the hero) cancels a rest at once. Reduced motion: the settle is instant and the return is a fade.
export default function useCompanionDrag(
  spirit: LightSpiritMood,
  reduced: boolean,
  visibility: MotionValue<string>,
): CompanionDrag {
  const pinX = useMotionValue(0);
  const pinY = useMotionValue(0);
  const blend = useMotionValue(1);
  const fade = useMotionValue(1);
  const el = useRef<HTMLElement | null>(null);
  const timers = useRef({ rest: 0 });
  const anims = useRef<AnimationPlaybackControls[]>([]);
  const { setHeld } = spirit;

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
    let touchId: number | null = null;
    let touchStart = { x: 0, y: 0 };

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

    // mouse / pen
    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === "touch" || e.button !== 0) return;
      e.preventDefault();
      grab(e.clientX, e.clientY);
      // follow the pointer anywhere on the page while held, even when it outruns the spirit
      window.addEventListener("pointermove", onPointerMove);
      window.addEventListener("pointerup", onPointerUp);
      window.addEventListener("pointercancel", onPointerUp);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (grabbed && e.pointerType !== "touch") move(e.clientX, e.clientY);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      release();
    };

    // touch: hold to grab
    const onTouchStart = (e: TouchEvent) => {
      if (touchId !== null) return;
      const t = e.changedTouches[0];
      touchId = t.identifier;
      touchStart = { x: t.clientX, y: t.clientY };
      holdTimer = window.setTimeout(() => grab(touchStart.x, touchStart.y), COMPANION_DRAG.holdMs);
    };
    const find = (e: TouchEvent) => Array.from(e.changedTouches).find((c) => c.identifier === touchId);
    const onTouchMove = (e: TouchEvent) => {
      const t = find(e);
      if (!t) return;
      if (grabbed) {
        e.preventDefault();   // the drag doesn't scroll the page
        move(t.clientX, t.clientY);
      } else if (Math.hypot(t.clientX - touchStart.x, t.clientY - touchStart.y) > COMPANION_DRAG.slopPx) {
        window.clearTimeout(holdTimer);   // a scroll: leave it to the page
      }
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (!find(e)) return;
      window.clearTimeout(holdTimer);
      touchId = null;
      release();
    };

    node.addEventListener("pointerdown", onPointerDown);
    node.addEventListener("touchstart", onTouchStart, { passive: true });
    node.addEventListener("touchmove", onTouchMove, { passive: false });
    node.addEventListener("touchend", onTouchEnd);
    node.addEventListener("touchcancel", onTouchEnd);
    return () => {
      window.clearTimeout(holdTimer);
      node.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      node.removeEventListener("touchstart", onTouchStart);
      node.removeEventListener("touchmove", onTouchMove);
      node.removeEventListener("touchend", onTouchEnd);
      node.removeEventListener("touchcancel", onTouchEnd);
    };
    // el is set by `bind` during commit, before this effect runs
  }, [reduced, setHeld, goHome, stopAll, pinX, pinY, blend, fade]);

  return { pinX, pinY, blend, fade, bind };
}
