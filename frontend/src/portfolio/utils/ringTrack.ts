// Points spaced evenly along a closed SVG path, computed in plain JS from its path data: no DOM, no
// getPointAtLength (which costs about a millisecond per call on a throttled phone and blocked start-up).
// Handles absolute M / C / Z, which is all the hero's ring tracks use (RING_TRACKS in data/hero.ts); returns null
// for anything else, so the caller can fall back to measuring the rendered path.

type Cubic = [number, number, number, number, number, number, number, number];

// Steps each cubic is flattened into before resampling by arc length. The rings' segments are a few hundred px
// long and gently curved, so the chord error at this density is far below a pixel.
const STEPS_PER_CURVE = 96;

function parseCubics(d: string): Cubic[] | null {
  const tokens = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e[-+]?\d+)?/g);
  if (!tokens) return null;
  const curves: Cubic[] = [];
  let i = 0;
  let cmd = "";
  let x = 0;
  let y = 0;
  let startX = 0;
  let startY = 0;
  const num = () => Number(tokens[i++]);
  while (i < tokens.length) {
    if (/[a-zA-Z]/.test(tokens[i])) cmd = tokens[i++];
    if (cmd === "M") {
      x = startX = num();
      y = startY = num();
      cmd = "";   // extra coordinate pairs after M would be lines: not handled (falls to null below)
    } else if (cmd === "C") {
      const c: Cubic = [x, y, num(), num(), num(), num(), num(), num()];
      if (c.some(Number.isNaN)) return null;
      curves.push(c);
      x = c[6];
      y = c[7];
    } else if (cmd === "Z" || cmd === "z") {
      if (x !== startX || y !== startY) curves.push([x, y, x, y, startX, startY, startX, startY]);
      x = startX;
      y = startY;
      cmd = "";   // numbers right after Z are malformed: fall to null below rather than loop
    } else {
      return null;
    }
  }
  return curves.length ? curves : null;
}

// `n` points evenly spaced by arc length around the closed path, starting at its first point; null if the path
// uses commands this doesn't handle.
export function sampleClosedPath(d: string, n: number): { x: Float32Array; y: Float32Array } | null {
  const curves = parseCubics(d);
  if (!curves) return null;
  // flatten into a polyline with cumulative length
  const m = curves.length * STEPS_PER_CURVE;
  const px = new Float64Array(m + 1);
  const py = new Float64Array(m + 1);
  const len = new Float64Array(m + 1);
  let k = 0;
  px[0] = curves[0][0];
  py[0] = curves[0][1];
  for (const [x0, y0, x1, y1, x2, y2, x3, y3] of curves) {
    for (let s = 1; s <= STEPS_PER_CURVE; s++) {
      const t = s / STEPS_PER_CURVE;
      const u = 1 - t;
      const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, e = t * t * t;
      k++;
      px[k] = a * x0 + b * x1 + c * x2 + e * x3;
      py[k] = a * y0 + b * y1 + c * y2 + e * y3;
      len[k] = len[k - 1] + Math.hypot(px[k] - px[k - 1], py[k] - py[k - 1]);
    }
  }
  // resample at even arc length
  const total = len[m];
  const x = new Float32Array(n);
  const y = new Float32Array(n);
  let j = 0;
  for (let i = 0; i < n; i++) {
    const target = (total * i) / n;
    while (j < m - 1 && len[j + 1] < target) j++;
    const span = len[j + 1] - len[j];
    const f = span > 0 ? (target - len[j]) / span : 0;
    x[i] = px[j] + (px[j + 1] - px[j]) * f;
    y[i] = py[j] + (py[j + 1] - py[j]) * f;
  }
  return { x, y };
}
