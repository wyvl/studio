import { useEffect } from "react";
import type { MotionValue } from "motion/react";
import { ORBIT_GATE } from "../data/sound";
import { setLoop, setLoopLevel } from "../utils/sound";

const SAMPLE_MS = 40;

// orbit.mp3 follows the hero's 2.5D movement (owner, 2026-12-01): it fades in while the stage tilts and fades out once
// it settles. The tilt speed |Δ(nx, ny)|/s is sampled every SAMPLE_MS on the smoothed pointer; the gate opens after
// onHoldMs above onSpeed and closes after offHoldMs below offSpeed (hysteresis + debounce, so it never flutters).
// Leaving the hero closes it. While it plays, its level follows the cursor's distance from the stage centre (louder
// near the centre, quieter far away; ORBIT_GATE.distance). Reduced motion needs no case: useStagePointer then never moves nx / ny.
export default function useParallaxSound(nx: MotionValue<number>, ny: MotionValue<number>, inView: boolean) {
  useEffect(() => {
    if (!inView) {
      setLoop("orbit", false);
      return;
    }
    let lx = nx.get();
    let ly = ny.get();
    let lt = performance.now();
    let moving = false;
    let aboveSince = 0;
    let belowSince = 0;
    const id = window.setInterval(() => {
      const now = performance.now();
      const x = nx.get();
      const y = ny.get();
      const dt = (now - lt) / 1000;
      const speed = dt > 0 ? Math.hypot(x - lx, y - ly) / dt : 0;
      lx = x;
      ly = y;
      lt = now;
      if (!moving) {
        if (speed > ORBIT_GATE.onSpeed) {
          aboveSince ||= now;
          if (now - aboveSince >= ORBIT_GATE.onHoldMs) {
            moving = true;
            belowSince = 0;
          }
        } else aboveSince = 0;
      } else if (speed < ORBIT_GATE.offSpeed) {
        belowSince ||= now;
        if (now - belowSince >= ORBIT_GATE.offHoldMs) {
          moving = false;
          aboveSince = 0;
        }
      } else belowSince = 0;
      const { near, far, min } = ORBIT_GATE.distance;
      const t = Math.max(0, Math.min(1, (Math.hypot(x, y) - near) / (far - near)));
      setLoopLevel("orbit", 1 - (1 - min) * t * t * (3 - 2 * t));
      setLoop("orbit", moving);
    }, SAMPLE_MS);
    return () => {
      window.clearInterval(id);
      setLoop("orbit", false);
    };
  }, [nx, ny, inView]);
}
