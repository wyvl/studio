import { useCallback, useRef, type RefObject } from "react";
import { animate, useMotionValue } from "motion/react";
import { lerp, type Box, type Geom, type Point } from "../utils/choreographyMath";
import { CHASE_Y_SHARE, curveDuration } from "../utils/companionPath";
import { quadraticAt, spotControl } from "../utils/companionMotion";

export type MoverState = {
  active: boolean;         // section mode (past the hero runway) owns the companion
  targetC: Point;          // where the companion is heading
  targetM: number;
  anims: { stop: () => void }[];
};

// The companion's position (posX, posY) and mirror (mirrorM) once it leaves the hero runway, and the three ways
// useScrollChoreography moves it: place (jump), chase (springs toward a moving target) and animateToSpot (a timed
// curve to a resting spot). Every move stops the one before it.
export default function useCompanionMover(reducedRef: RefObject<boolean>) {
  const curveT = useMotionValue(0);
  const posX = useMotionValue(0);
  const posY = useMotionValue(0);
  const mirrorM = useMotionValue(0);
  const stateRef = useRef<MoverState>({ active: false, targetC: { x: 0, y: 0 }, targetM: 0, anims: [] });
  // the chase target, so an unchanged target doesn't restart the springs
  const chaseRef = useRef<{ x: number; y: number; m: number } | null>(null);

  // stable (it only touches refs), so effects can depend on it
  const stop = useCallback(() => {
    for (const a of stateRef.current.anims) a.stop();
    stateRef.current.anims = [];
    chaseRef.current = null;
  }, []);

  const place = (c: Point, m: number) => {
    stop();
    posX.set(c.x);
    posY.set(c.y);
    mirrorM.set(m);
  };

  // Spring toward a moving target, keeping the current velocity on every retarget (no kinks, no jumps).
  const chase = (g: Geom, c: Point, m: number) => {
    const prev = chaseRef.current;
    if (prev && Math.abs(prev.x - c.x) < 0.5 && Math.abs(prev.y - c.y) < 0.5 && Math.abs(prev.m - m) < 0.001) return;
    const sec = curveDuration(Math.hypot(c.x - posX.get(), c.y - posY.get()), g);
    stop();
    const spring = (visualDuration: number) => ({ type: "spring" as const, visualDuration, bounce: 0 });
    stateRef.current.anims = [
      animate(posX, c.x, spring(sec)),
      animate(posY, c.y, spring(sec * CHASE_Y_SHARE)),
      animate(mirrorM, m, spring(sec)),
    ];
    chaseRef.current = { x: c.x, y: c.y, m };
  };

  const animateToSpot = (g: Geom, guide: Box, targetC: Point, targetM: number, snap: boolean) => {
    const st = stateRef.current;
    const startC = { x: posX.get(), y: posY.get() };
    const startM = mirrorM.get();
    st.targetC = targetC;
    st.targetM = targetM;
    stop();
    if (snap || reducedRef.current) {
      place(targetC, targetM);
      return;
    }
    const dist = Math.hypot(targetC.x - startC.x, targetC.y - startC.y) || 1;
    const ctrlC = spotControl(g, guide, startC, targetC);
    curveT.set(0);
    st.anims = [
      animate(curveT, 1, {
        duration: curveDuration(dist, g),
        ease: "easeInOut",
        onUpdate: (t) => {
          const p = quadraticAt(startC, ctrlC, targetC, t);
          posX.set(p.x);
          posY.set(p.y);
          mirrorM.set(lerp(startM, targetM, t));
        },
      }),
    ];
  };

  return { posX, posY, mirrorM, stateRef, stop, place, chase, animateToSpot };
}
