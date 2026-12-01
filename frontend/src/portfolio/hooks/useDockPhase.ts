import { useEffect, useRef, useState, type RefObject } from "react";
import { animate, useMotionValue, useMotionValueEvent, type MotionValue } from "motion/react";
import { PHASE, REDUCED_CROSSFADE_MS, SEQ_K, SPIRIT_REST } from "../data/scroll";
import { onScreen, progress, type Geom } from "../utils/choreographyMath";
import { moveStartFor } from "../utils/companionPath";

// The hero runway's dock phase and its reduced-motion snaps, for useScrollChoreography:
// - docked: the dock has reached the bottom (p >= PHASE.dock[1]); read by the sound toggle
// - relTimed: once docked, the companion finishes reaching its corner on a timer (PHASE.relocateDurationSec) rather
//   than on scroll; it eases back to 0 when the dock leaves the bottom
// - snapped / fade: under reduced motion the runway jumps between its two states, and the intro sequence between
//   K0 and K5; fade crossfades each jump
export default function useDockPhase(
  scrollYProgress: MotionValue<number>,
  geom: MotionValue<Geom | null>,
  seqPp: MotionValue<number>,
  reduced: boolean,
  reducedRef: RefObject<boolean>,
) {
  const fade = useMotionValue(1);
  const relTimed = useMotionValue(0);
  const [snapped, setSnapped] = useState(false);
  const [docked, setDocked] = useState(false);
  const dockedRef = useRef(false);
  const relAnimRef = useRef<{ stop: () => void } | null>(null);

  // reduced motion: the sequence snaps K0 ↔ K5 at K1; crossfade like the hero's snap
  const seqSnapRef = useRef(false);
  useMotionValueEvent(seqPp, "change", (v) => {
    if (!reducedRef.current) return;
    const snappedSeq = v >= SEQ_K.k1;
    if (snappedSeq === seqSnapRef.current) return;
    seqSnapRef.current = snappedSeq;
    animate(fade, [0, 1], { duration: REDUCED_CROSSFADE_MS / 1000, ease: "easeOut" });
  });

  // Once the dock reaches the bottom (p >= PHASE.dock[1]), finish reaching the corner within relocateDurationSec.
  useEffect(() => {
    if (scrollYProgress.get() >= PHASE.dock[1]) {
      dockedRef.current = true;
      setDocked(true);
      relTimed.set(1);
    }
  }, [scrollYProgress, relTimed]);

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    setDocked(v >= PHASE.dock[1]);
    if (reducedRef.current) {
      setSnapped(v >= PHASE.dock[1]);
      return;
    }
    const isDocked = v >= PHASE.dock[1];
    if (isDocked && !dockedRef.current) {
      dockedRef.current = true;
      relAnimRef.current?.stop();
      const g = geom.get();
      if (g) {
        const travel = Math.max(0, g.vh - g.dockTop - g.dockH - g.dockBottom);
        const shrinkEnd = onScreen(g, SPIRIT_REST).y + (SPIRIT_REST.height * g.s) / 2 + g.dockH / 2;
        const moveStart = moveStartFor(g, shrinkEnd, travel);
        const currentScrollRel = progress(v, [moveStart, PHASE.relocateEnd]);
        relTimed.set(Math.max(relTimed.get(), currentScrollRel));
      }
      relAnimRef.current = animate(relTimed, 1, { duration: PHASE.relocateDurationSec, ease: "linear" });
    } else if (!isDocked && dockedRef.current) {
      dockedRef.current = false;
      relAnimRef.current?.stop();
      relAnimRef.current = animate(relTimed, 0, { duration: 0.3, ease: "easeOut" });
    }
  });
  useEffect(() => {
    if (!reduced) {
      fade.set(1);
      return;
    }
    setSnapped(scrollYProgress.get() >= PHASE.dock[1]);
  }, [reduced, fade, scrollYProgress]);
  const firstSnap = useRef(true);
  useEffect(() => {
    if (firstSnap.current) {
      firstSnap.current = false;
      return;
    }
    if (!reduced) return;
    const anim = animate(fade, [0, 1], { duration: REDUCED_CROSSFADE_MS / 1000, ease: "easeOut" });
    return () => anim.stop();
  }, [snapped, reduced, fade]);

  useEffect(() => () => relAnimRef.current?.stop(), []);

  return { fade, relTimed, snapped, docked };
}
