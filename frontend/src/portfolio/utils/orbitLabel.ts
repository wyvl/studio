// The orbit name label's geometry (docs/designs/2026-12-02-portfolio-orbit-name-label-companion-taps.md §1.3). Pure.
// The label rides ring B's track, offset `offsetPx` to the glyphs' side, in two orientations: `forward` follows the
// track's own direction (left → right along the top, far arc) and `reverse` runs against it (left → right along the
// bottom, near arc), so it always reads upright. Both trail the dot: forward ends `gap` before it, reverse starts `gap`
// after it in reading order. Which one shows is picked by the depth at the label's middle (flipOpacity).
import { ORBIT_LABEL, RING_TRACKS, TRACK_SAMPLES } from "../data/hero";
import { sampleClosedPath } from "./ringTrack";
import type { PortfolioVariant } from "../../shared/site/routes";

// The label's DOM: one <text><textPath> per ring part × orientation (hero/OrbitLabel), written every frame by useSatellites.
export type LabelOrientation = "fwd" | "rev";
export type LabelPart = "back" | "front";
export type LabelEl = { text: SVGTextElement | null; path: SVGTextPathElement | null };
export type LabelEls = Record<`${LabelPart}-${LabelOrientation}`, LabelEl>;

export const emptyLabelEls = (): LabelEls => ({
  "back-fwd": { text: null, path: null },
  "back-rev": { text: null, path: null },
  "front-fwd": { text: null, path: null },
  "front-rev": { text: null, path: null },
});

export type LabelTrack = {
  d: string;          // polyline over two laps, so a startOffset in [0, length) plus the text never runs off the end
  cum: Float64Array;  // cumulative length at each of this track's own points, n + 1 entries (the last closes the lap)
  length: number;     // one lap
};
export type LabelTracks = { n: number; forward: LabelTrack; reverse: LabelTrack };

const mod = (v: number, m: number) => ((v % m) + m) % m;

function track(px: Float64Array, py: Float64Array): LabelTrack {
  const n = px.length;
  const cum = new Float64Array(n + 1);
  for (let i = 1; i <= n; i++) cum[i] = cum[i - 1] + Math.hypot(px[i % n] - px[i - 1], py[i % n] - py[i - 1]);
  const pts: string[] = [];
  for (let lap = 0; lap < 2; lap++) for (let i = 0; i < n; i++) pts.push(`${px[i].toFixed(1)} ${py[i].toFixed(1)}`);
  pts.push(`${px[0].toFixed(1)} ${py[0].toFixed(1)}`);
  return { d: `M${pts.join("L")}`, cum, length: cum[n] };
}

// Both orientations' offset curves from the ring's samples (x, y: evenly spaced, closed). The reverse track's point j
// is the forward sample (n − j) mod n.
export function labelTracks(x: ArrayLike<number>, y: ArrayLike<number>, offsetPx: number): LabelTracks {
  const n = x.length;
  const fx = new Float64Array(n);
  const fy = new Float64Array(n);
  const rx = new Float64Array(n);
  const ry = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const a = (i - 1 + n) % n;
    const b = (i + 1) % n;
    const tx = x[b] - x[a];
    const ty = y[b] - y[a];
    const len = Math.hypot(tx, ty) || 1;
    // left of the direction of travel, y down: (ty, −tx); glyphs stand on that side of a textPath
    const lx = ty / len;
    const ly = -tx / len;
    fx[i] = x[i] + offsetPx * lx;
    fy[i] = y[i] + offsetPx * ly;
    const j = (n - i) % n;
    rx[j] = x[i] - offsetPx * lx;
    ry[j] = y[i] - offsetPx * ly;
  }
  return { n, forward: track(fx, fy), reverse: track(rx, ry) };
}

// Arc length along `t` at fractional point index f (its own indexing).
function lengthAt(t: LabelTrack, n: number, f: number): number {
  const g = mod(f, n);
  const i = Math.floor(g);
  return t.cum[i] + (t.cum[i + 1] - t.cum[i]) * (g - i);
}

// Fractional point index at arc length s along `t` (inverse of lengthAt).
function indexAt(t: LabelTrack, n: number, s: number): number {
  const v = mod(s, t.length);
  let lo = 0;
  let hi = n;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (t.cum[mid] <= v) lo = mid;
    else hi = mid;
  }
  const span = t.cum[lo + 1] - t.cum[lo];
  return lo + (span > 0 ? (v - t.cum[lo]) / span : 0);
}

// Arc length of the dot (at `phase` of a lap, in the ring's sample indexing) along each orientation.
export function dotLengths(t: LabelTracks, phase: number): { forward: number; reverse: number } {
  const f = phase * t.n;
  return { forward: lengthAt(t.forward, t.n, f), reverse: lengthAt(t.reverse, t.n, t.n - f) };
}

// Each orientation's startOffset, and the ring sample index under the label's middle (for its depth).
export function labelPlacement(
  t: LabelTracks,
  phase: number,
  textLen: number,
  gap: number,
): { forward: number; reverse: number; forwardMid: number; reverseMid: number } {
  const dot = dotLengths(t, phase);
  const forward = mod(dot.forward - gap - textLen, t.forward.length);
  const reverse = mod(dot.reverse + gap, t.reverse.length);
  const forwardMid = mod(Math.round(indexAt(t.forward, t.n, forward + textLen / 2)), t.n);
  const reverseMid = mod(t.n - Math.round(indexAt(t.reverse, t.n, reverse + textLen / 2)), t.n);
  return { forward, reverse, forwardMid, reverseMid };
}

function smoothstep(edge0: number, edge1: number, v: number): number {
  const k = Math.max(0, Math.min(1, (v - edge0) / (edge1 - edge0)));
  return k * k * (3 - 2 * k);
}

// Forward shows on the far arc (depth > 0), reverse on the near arc; both are hidden right at the tips (|depth| small),
// so the reading order never flips in view. Pass each orientation the depth at its own middle.
export function flipOpacity(
  forwardDepth: number,
  reverseDepth: number,
  flip: { hideBelow: number; showAbove: number },
): { forward: number; reverse: number } {
  return {
    forward: smoothstep(flip.hideBelow, flip.showAbove, forwardDepth),
    reverse: smoothstep(flip.hideBelow, flip.showAbove, -reverseDepth),
  };
}

// The label's parts for a variant: the name, title and place; on phones the name only.
export function orbitLabelParts(variant: PortfolioVariant, phone: boolean): readonly string[] {
  return phone ? [ORBIT_LABEL.name] : [ORBIT_LABEL.name, ORBIT_LABEL.title[variant], ORBIT_LABEL.place];
}

let cached: LabelTracks | null | undefined;

// The label's tracks for ORBIT_LABEL.ring, built once per page load from the same samples the dots ride on.
// null if the ring's path can't be sampled in JS (the label is then left out).
export function orbitLabelTracks(): LabelTracks | null {
  if (cached === undefined) {
    const s = sampleClosedPath(RING_TRACKS[ORBIT_LABEL.ring], TRACK_SAMPLES);
    cached = s ? labelTracks(s.x, s.y, ORBIT_LABEL.offsetPx) : null;
  }
  return cached;
}
