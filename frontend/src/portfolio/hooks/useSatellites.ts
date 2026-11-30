import { useEffect, useRef, type RefObject } from "react";
import {
  RING_DEPTH, RING_PERIOD_S, SATELLITE_BACK_OPACITY, SATELLITES, TRACK_SAMPLES, type RingId,
} from "../data/hero";

type Dots = RefObject<(SVGCircleElement | null)[]>;
type Tracks = RefObject<Partial<Record<RingId, SVGPathElement | null>>>;

// Points along one ring path plus, per point, its depth (−1 nearest … +1 farthest, see RING_DEPTH).
type Table = { x: Float32Array; y: Float32Array; depth: Float32Array };

// Depth uses the ring's fixed RING_DEPTH axis, the same one OrbitLayer splits and fades the line with,
// so a dot changes layer exactly where its line does.
function sampleTrack(path: SVGPathElement, ring: RingId): Table {
  const n = TRACK_SAMPLES;
  const { cx, cy, ux, uy, near, far } = RING_DEPTH[ring];
  const length = path.getTotalLength();
  const x = new Float32Array(n);
  const y = new Float32Array(n);
  const depth = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const p = path.getPointAtLength((length * i) / n);
    x[i] = p.x;
    y[i] = p.y;
    const proj = (p.x - cx) * ux + (p.y - cy) * uy;
    depth[i] = Math.max(-1, Math.min(1, proj / (proj > 0 ? far : near)));
  }
  return { x, y, depth };
}

function nearestPhase(table: Table, px: number, py: number): number {
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < table.x.length; i++) {
    const d = (table.x[i] - px) ** 2 + (table.y[i] - py) ** 2;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best / table.x.length;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Moves every satellite along its ring path (sampled once into a lookup table, so each dot's center stays
// exactly on the line). Each dot exists twice: `back` (behind the light spirit and the lockup) and `front`;
// on the far half of its ring (depth > 0) the back copy shows, dimmed, elsewhere the front one.
// running: animate (false pauses, e.g. off-screen). still: reduced motion, Figma positions, no dimming.
export default function useSatellites(tracks: Tracks, back: Dots, front: Dots, running: boolean, still: boolean) {
  const elapsed = useRef(0);

  useEffect(() => {
    const tables: Partial<Record<RingId, Table>> = {};
    for (const ring of Object.keys(RING_PERIOD_S) as RingId[]) {
      const path = tracks.current[ring];
      if (path) tables[ring] = sampleTrack(path, ring);
    }
    const phases = SATELLITES.map((sat) => {
      const table = tables[sat.ring];
      return table ? nearestPhase(table, sat.x, sat.y) : 0;
    });

    const draw = () => {
      SATELLITES.forEach((sat, i) => {
        const table = tables[sat.ring];
        if (!table) return;
        const n = table.x.length;
        const phase = (phases[i] + (still ? 0 : elapsed.current / RING_PERIOD_S[sat.ring])) % 1;
        const f = phase * n;
        const i0 = Math.floor(f) % n;
        const i1 = (i0 + 1) % n;
        const k = f - Math.floor(f);
        const x = table.x[i0] + (table.x[i1] - table.x[i0]) * k;
        const y = table.y[i0] + (table.y[i1] - table.y[i0]) * k;
        const depth = table.depth[i0] + (table.depth[i1] - table.depth[i0]) * k;
        const behind = !still && depth > 0;
        const backOpacity = behind ? 1 - (1 - SATELLITE_BACK_OPACITY) * smoothstep(0, 0.3, depth) : 0;
        for (const [dot, opacity] of [[back.current[i], backOpacity], [front.current[i], behind ? 0 : 1]] as const) {
          if (!dot) continue;
          dot.setAttribute("cx", x.toFixed(2));
          dot.setAttribute("cy", y.toFixed(2));
          dot.setAttribute("opacity", opacity.toFixed(3));
        }
      });
    };

    draw();
    if (!running || still) return;
    let last = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      elapsed.current += (now - last) / 1000;
      last = now;
      draw();
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [tracks, back, front, running, still]);
}
