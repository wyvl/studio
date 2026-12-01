import { useEffect, useRef, type RefObject } from "react";
import {
  ORBIT_LABEL, RING_DEPTH, RING_PERIOD_S, RING_TRACKS, SATELLITE_BACK_OPACITY, SATELLITE_RADIUS, SATELLITES, TRACK_SAMPLES,
  type RingId,
} from "../data/hero";
import { flipOpacity, labelPlacement, orbitLabelTracks, type LabelEls } from "../utils/orbitLabel";
import { sampleClosedPath } from "../utils/ringTrack";

type Dots = RefObject<(SVGCircleElement | null)[]>;
type Tracks = RefObject<Partial<Record<RingId, SVGPathElement | null>>>;
// The orbit name label's elements; `key` changes whenever its text does (variant, phone), so it is measured again.
type Label = { els: RefObject<LabelEls>; key: string };

// Points along one ring path plus, per point, its depth (−1 nearest … +1 farthest, see RING_DEPTH).
type Table = { x: Float32Array; y: Float32Array; depth: Float32Array };

// How many points are read off the rendered path when the path data can't be sampled in JS (sampleClosedPath).
// getPointAtLength is slow (≈ 1 ms a call on a throttled phone), so the table's TRACK_SAMPLES points are filled in
// between these with a closed Catmull-Rom spline.
const PATH_READS = 72;

// One closed uniform Catmull-Rom segment between p1 and p2, at u ∈ [0, 1).
function catmullRom(p0: number, p1: number, p2: number, p3: number, u: number): number {
  return 0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u * u * u);
}

// Fallback: TRACK_SAMPLES points measured off the rendered path.
function readPath(path: SVGPathElement): { x: Float32Array; y: Float32Array } {
  const n = TRACK_SAMPLES;
  const k = PATH_READS;
  const length = path.getTotalLength();
  const kx = new Float32Array(k);
  const ky = new Float32Array(k);
  for (let j = 0; j < k; j++) {
    const p = path.getPointAtLength((length * j) / k);
    kx[j] = p.x;
    ky[j] = p.y;
  }
  const x = new Float32Array(n);
  const y = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = (i * k) / n;
    const j = Math.floor(t);
    const u = t - j;
    const a = (j - 1 + k) % k, b = j % k, c = (j + 1) % k, d = (j + 2) % k;
    x[i] = catmullRom(kx[a], kx[b], kx[c], kx[d], u);
    y[i] = catmullRom(ky[a], ky[b], ky[c], ky[d], u);
  }
  return { x, y };
}

// Depth uses the ring's fixed RING_DEPTH axis, the same one OrbitLayer splits and fades the line with,
// so a dot changes layer exactly where its line does. The points come from the path data in plain JS (cheap);
// only a path it can't parse is measured off the DOM.
function sampleTrack(path: SVGPathElement, ring: RingId): Table {
  const { cx, cy, ux, uy, near, far } = RING_DEPTH[ring];
  const { x, y } = sampleClosedPath(RING_TRACKS[ring], TRACK_SAMPLES) ?? readPath(path);
  const depth = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) {
    const proj = (x[i] - cx) * ux + (y[i] - cy) * uy;
    depth[i] = Math.max(-1, Math.min(1, proj / (proj > 0 ? far : near)));
  }
  return { x, y, depth };
}

// The rings' paths are fixed (RING_TRACKS, in the SVG's own units), so each table is built once per page load,
// not again every time the hero scrolls back into view.
const TABLES: Partial<Record<RingId, Table>> = {};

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
// label: the orbit name label rides behind ORBIT_LABEL.satellite at that dot's exact phase
// (docs/designs/2026-12-02-portfolio-orbit-name-label-companion-taps.md §1.4).
export default function useSatellites(
  tracks: Tracks,
  back: Dots,
  front: Dots,
  running: boolean,
  still: boolean,
  label?: Label,
) {
  const elapsed = useRef(0);
  const labelEls = label?.els;
  const labelKey = label?.key;

  useEffect(() => {
    return start();

    function start(): () => void {
      const tables = TABLES;
      for (const ring of Object.keys(RING_PERIOD_S) as RingId[]) {
        const path = tracks.current[ring];
        if (path && !tables[ring]) tables[ring] = sampleTrack(path, ring);
      }
      const phases = SATELLITES.map((sat) => {
        const table = tables[sat.ring];
        return table ? nearestPhase(table, sat.x, sat.y) : 0;
      });

      // the label: its tracks, and its text length (measured once the font is in; 0 = not yet, keep it hidden)
      const labelTracks = labelEls ? orbitLabelTracks() : null;
      let textLen = 0;
      let cancelled = false;
      const measure = () => {
        const el = labelEls?.current["front-rev"].text;
        textLen = el ? el.getComputedTextLength() : 0;
      };
      const drawLabel = (phase: number) => {
        const els = labelEls?.current;
        const table = tables[ORBIT_LABEL.ring];
        if (!els || !labelTracks || !table) return;
        const show = textLen > 0 && labelTracks.n === table.depth.length;
        let fwd = 0;
        let rev = 0;
        if (show) {
          const p = labelPlacement(labelTracks, phase, textLen, SATELLITE_RADIUS + ORBIT_LABEL.dotGap);
          const o = flipOpacity(table.depth[p.forwardMid], table.depth[p.reverseMid], ORBIT_LABEL.flip);
          fwd = o.forward;
          rev = o.reverse;
          for (const part of ["back", "front"] as const) {
            els[`${part}-fwd`].path?.setAttribute("startOffset", p.forward.toFixed(2));
            els[`${part}-rev`].path?.setAttribute("startOffset", p.reverse.toFixed(2));
          }
        }
        for (const part of ["back", "front"] as const) {
          const k = part === "back" ? ORBIT_LABEL.backOpacity : ORBIT_LABEL.frontOpacity;
          els[`${part}-fwd`].text?.setAttribute("opacity", (k * fwd).toFixed(3));
          els[`${part}-rev`].text?.setAttribute("opacity", (k * rev).toFixed(3));
        }
      };

      const draw = () => {
        SATELLITES.forEach((sat, i) => {
          const table = tables[sat.ring];
          if (!table) return;
          const n = table.x.length;
          const phase = (phases[i] + (still ? 0 : elapsed.current / RING_PERIOD_S[sat.ring])) % 1;
          if (i === ORBIT_LABEL.satellite) drawLabel(phase);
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

      measure();
      draw();
      // measure again once the web font is in (the first measure may be the fallback font's)
      if (labelEls) {
        document.fonts?.ready.then(() => {
          if (cancelled) return;
          measure();
          draw();
        });
      }
      if (!running || still) {
        return () => {
          cancelled = true;
        };
      }
      let last = performance.now();
      let frame = requestAnimationFrame(function tick(now) {
        elapsed.current += (now - last) / 1000;
        last = now;
        draw();
        frame = requestAnimationFrame(tick);
      });
      return () => {
        cancelled = true;
        cancelAnimationFrame(frame);
      };
    }
  }, [tracks, back, front, running, still, labelEls, labelKey]);
}
