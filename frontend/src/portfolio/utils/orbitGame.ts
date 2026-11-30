// Pure geometry for the footer orbit game (no React, no DOM). Angles θ are measured from the ellipse's apex,
// clockwise (θ > 0 = right of the apex), in radians unless named *Deg. Game px.

export type Ellipse = { cx: number; cy: number; rx: number; ry: number };
export type Pt = { x: number; y: number };

export const deg = (d: number) => (d * Math.PI) / 180;

export function pointAt(e: Ellipse, theta: number): Pt {
  return { x: e.cx + e.rx * Math.sin(theta), y: e.cy - e.ry * Math.cos(theta) };
}

// The outward unit normal at θ.
export function normalAt(e: Ellipse, theta: number): Pt {
  const nx = Math.sin(theta) / e.rx;
  const ny = -Math.cos(theta) / e.ry;
  const len = Math.hypot(nx, ny) || 1;
  return { x: nx / len, y: ny / len };
}

// A point lifted `h` along the outward normal.
export function liftedAt(e: Ellipse, theta: number, h: number): Pt {
  const p = pointAt(e, theta);
  const n = normalAt(e, theta);
  return { x: p.x + n.x * h, y: p.y + n.y * h };
}

// The icons' track: sampled θ from +π down to −π (the travel direction: right → over the apex → left → below),
// with the cumulative arc length u at each sample.
export type Track = { e: Ellipse; thetas: Float64Array; u: Float64Array; length: number };

export function buildTrack(e: Ellipse, samples = 1440): Track {
  const thetas = new Float64Array(samples + 1);
  const u = new Float64Array(samples + 1);
  let prev = pointAt(e, Math.PI);
  for (let i = 0; i <= samples; i++) {
    const th = Math.PI - (2 * Math.PI * i) / samples;
    const p = pointAt(e, th);
    thetas[i] = th;
    u[i] = i === 0 ? 0 : u[i - 1] + Math.hypot(p.x - prev.x, p.y - prev.y);
    prev = p;
  }
  return { e, thetas, u, length: u[samples] };
}

// θ at arc length u (wrapped into the lap).
export function thetaAtU(t: Track, u: number): number {
  const L = t.length;
  const w = ((u % L) + L) % L;
  let lo = 0;
  let hi = t.u.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (t.u[mid] <= w) lo = mid;
    else hi = mid;
  }
  const span = t.u[hi] - t.u[lo] || 1;
  return t.thetas[lo] + ((w - t.u[lo]) / span) * (t.thetas[hi] - t.thetas[lo]);
}

// The visible stretch of the track: the contiguous run through the apex whose icon box stays inside the frame
// (x within [xMin, xMax], y below the frame bottom hides it). Returns arc lengths [from, to] (from = right end).
export function visibleRange(t: Track, view: { xMin: number; xMax: number; yMax: number }, pad: number): [number, number] {
  const n = t.thetas.length;
  const ok = (i: number) => {
    const p = pointAt(t.e, t.thetas[i]);
    return p.x >= view.xMin + pad && p.x <= view.xMax - pad && p.y <= view.yMax - pad;
  };
  let apex = 0;
  for (let i = 0; i < n; i++) if (Math.abs(t.thetas[i]) < Math.abs(t.thetas[apex])) apex = i;
  let a = apex;
  while (a > 0 && ok(a - 1)) a--;
  let b = apex;
  while (b < n - 1 && ok(b + 1)) b++;
  return [t.u[a], t.u[b]];
}

// Arc length at time tau (s) for a lap that starts at the visible stretch's right end: the visible part at
// speed.visible, the hidden rest at speed.hidden. Periodic with lapSeconds.
export function lapSeconds(t: Track, range: [number, number], speed: { visible: number; hidden: number }): number {
  const vis = range[1] - range[0];
  return vis / speed.visible + (t.length - vis) / speed.hidden;
}

export function lapPosition(
  tau: number,
  t: Track,
  range: [number, number],
  speed: { visible: number; hidden: number },
): { u: number; visible: boolean } {
  const T = lapSeconds(t, range, speed);
  const vis = range[1] - range[0];
  const visT = vis / speed.visible;
  const k = ((tau % T) + T) % T;
  if (k < visT) return { u: range[0] + k * speed.visible, visible: true };
  return { u: range[1] + (k - visT) * speed.hidden, visible: false };
}

// The jump's height at ms since it started (a parabola; 0 outside the jump).
export function jumpAt(ms: number, jump: { height: number; ms: number }): number {
  if (ms < 0 || ms >= jump.ms) return 0;
  const p = ms / jump.ms;
  return 4 * jump.height * p * (1 - p);
}

export const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
export const easeOut = (t: number) => 1 - (1 - t) ** 3;
export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
