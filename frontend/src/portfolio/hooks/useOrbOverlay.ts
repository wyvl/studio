import { useCallback, useEffect, useRef, type RefObject } from "react";
import type { MotionValue } from "motion/react";
import { mount, type OrbController } from "orb-companion";
import { CURSOR_LABEL_ATTR, HOLD_CURSOR_LABEL } from "../data/cursor";
import { COMPANION_DRAG } from "../data/scroll";
import { orbSource } from "../utils/orbSource";
import { playSound } from "../utils/sound";
import type { OverlayScroll } from "./useScrollChoreography";

// The light spirit's companion: the orb-companion package's orb, mounted into Companion's layer and driven by the
// scroll choreography (docs/designs/2026-12-07-portfolio-companion-orb-companion-package.md). Studio decides where it is
// and how big (every frame, setPosition / setSize); the package draws it and owns its mood, reactions, gaze, hold & drag
// and the return home 10 s after a drop. A tap that plays a reaction plays the spiritTap sound.
export default function useOrbOverlay(
  layer: RefObject<HTMLDivElement | null>,
  overlay: OverlayScroll,
  fade: MotionValue<number>,
) {
  const orbRef = useRef<OrbController | null>(null);

  useEffect(() => {
    const target = layer.current;
    if (!target) return;
    const source = () => orbSource(document.documentElement.clientWidth, window.devicePixelRatio || 1);
    let body = source();
    const orb = mount(target, {
      position: "manual",
      body,
      color: "transparent",
      eyeColor: "#ffffff",
      eyeEffect: "grain",
      eyeEffectStrength: 0.5,
      zIndex: 40,
      returnAfter: COMPANION_DRAG.restMs,
      drag: {
        holdMs: COMPANION_DRAG.holdMs,
        slopPx: COMPANION_DRAG.slopPx,
        settleSec: COMPANION_DRAG.settleSec,
        returnSec: COMPANION_DRAG.returnSec,
        returnPath: "line",
      },
      reducedMotion: "user",
      visible: overlay.visibility.get() === "visible",
    });
    orbRef.current = orb;
    // retargeted out of the shadow root, the YOU cursor and the click feedback see these on the host
    orb.element.setAttribute(CURSOR_LABEL_ATTR, HOLD_CURSOR_LABEL);
    orb.element.setAttribute("data-no-click-glow", "");

    const place = (f: { c: { x: number; y: number }; w: number } | null) => {
      if (!f) return;
      orb.setSize(f.w);
      orb.setPosition(f.c.x, f.c.y);
    };
    // cleared at 1, so the host is a stacking context only during the reduced-motion crossfade
    const setFade = (v: number) => {
      orb.element.style.opacity = v >= 1 ? "" : String(v);
    };
    place(overlay.frame.get());
    setFade(fade.get());
    const onResize = () => {
      const next = source();
      if (next === body) return;
      body = next;
      orb.setOptions({ body });
    };
    const offs = [
      overlay.frame.on("change", place),
      overlay.visibility.on("change", (v) => orb.setOptions({ visible: v === "visible" })),
      fade.on("change", setFade),
      orb.on("tap", ({ reaction }) => {
        if (reaction) playSound("spiritTap");
      }),
    ];
    window.addEventListener("resize", onResize);
    return () => {
      offs.forEach((off) => off());
      window.removeEventListener("resize", onResize);
      orb.destroy();
      orbRef.current = null;
    };
  }, [layer, overlay, fade]);

  // the dock's engage: a brief happy squint (the hero spirit gets its own)
  const smile = useCallback(() => orbRef.current?.smile(), []);
  return { smile };
}
