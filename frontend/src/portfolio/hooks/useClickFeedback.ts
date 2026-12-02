import { useEffect, type RefObject } from "react";
import { ACTIONABLE, BOB, CLICK_GLOW } from "../data/cursor";

// Mouse clicks on the portfolio (docs/designs/2026-12-01-portfolio-cursor-dock-hover-satellite-reveal.md §2): an actionable
// element (or its [data-bob] child) moves up and back, ease-in-out; anywhere else a soft radial glow blooms on the
// glow layer at the click point. One delegated pointerdown listener, no React state. Touch, pen and keyboard get neither.
// The bob animates the `translate` property additively, so it composes with motion's transform and any hover lift.
export default function useClickFeedback(layer: RefObject<HTMLDivElement | null>, reduced: boolean, enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      const target = e.target instanceof Element ? e.target : null;
      if (target?.closest("[data-no-click-glow]")) return;   // the orbit game, the sound toggle: their own feedback
      const actionable = target?.closest(ACTIONABLE);
      if (actionable) {
        if (reduced) return;
        const el = actionable.querySelector("[data-bob]") ?? actionable;
        el.animate([{ translate: "0 0" }, { translate: `0 ${-BOB.px}px` }, { translate: "0 0" }], {
          duration: BOB.durationMs,
          easing: "ease-in-out",
          composite: "add",
        });
        return;
      }
      const host = layer.current;
      if (!host) return;
      while (host.childElementCount >= CLICK_GLOW.maxLive) host.firstElementChild?.remove();
      const glow = document.createElement("span");
      glow.className = "click-glow";
      glow.style.left = `${e.clientX}px`;
      glow.style.top = `${e.clientY}px`;
      host.appendChild(glow);
      const frames = reduced
        ? [{ opacity: CLICK_GLOW.peakOpacity }, { opacity: 0 }]
        : [
            { opacity: CLICK_GLOW.peakOpacity, scale: 0.4 },
            { opacity: 0, scale: 1 },
          ];
      const anim = glow.animate(frames, {
        duration: reduced ? CLICK_GLOW.reducedMs : CLICK_GLOW.durationMs,
        easing: "ease-out",
        fill: "forwards",
      });
      anim.onfinish = () => glow.remove();
      anim.oncancel = () => glow.remove();
    };
    document.addEventListener("pointerdown", onDown, { passive: true });
    return () => document.removeEventListener("pointerdown", onDown);
  }, [layer, reduced, enabled]);
}
