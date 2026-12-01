import { describe, expect, it } from "vitest";
import { ORBIT_LABEL, RING_DEPTH, RING_TRACKS, TRACK_SAMPLES } from "../data/hero";
import { sampleClosedPath } from "./ringTrack";
import { dotLengths, flipOpacity, labelPlacement, labelTracks, orbitLabelParts, orbitLabelTracks } from "./orbitLabel";

const ring = sampleClosedPath(RING_TRACKS.b, TRACK_SAMPLES)!;
const n = ring.x.length;
const OFFSET = 9;
const t = labelTracks(ring.x, ring.y, OFFSET);

function point(d: string, k: number): [number, number] {
  const pts = d.slice(1).split("L");
  const [x, y] = pts[k].split(" ").map(Number);
  return [x, y];
}

// the distance from (px, py) to the ring's polyline
function distToRing(px: number, py: number): number {
  let best = Infinity;
  for (let i = 0; i < n; i++) {
    const ax = ring.x[i], ay = ring.y[i];
    const bx = ring.x[(i + 1) % n], by = ring.y[(i + 1) % n];
    const dx = bx - ax, dy = by - ay;
    const u = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
    best = Math.min(best, Math.hypot(px - (ax + u * dx), py - (ay + u * dy)));
  }
  return best;
}

describe("labelTracks", () => {
  it("offsets both curves offsetPx from the line", () => {
    for (const k of [0, Math.floor(n / 4), Math.floor(n / 2), Math.floor((3 * n) / 4)]) {
      for (const track of [t.forward, t.reverse]) {
        const [x, y] = point(track.d, k);
        expect(Math.abs(distToRing(x, y) - OFFSET)).toBeLessThan(0.5);
      }
    }
  });

  it("puts the two orientations on opposite sides of the line", () => {
    const i = Math.floor(n / 3);
    const [fx, fy] = point(t.forward.d, i);
    const [rx, ry] = point(t.reverse.d, (n - i) % n);
    // midpoint of the two offsets is back on the line
    expect(Math.hypot((fx + rx) / 2 - ring.x[i], (fy + ry) / 2 - ring.y[i])).toBeLessThan(0.2);
  });

  it("stands the glyphs above the line on both arcs (upright text)", () => {
    // top (far) arc: forward; bottom (near) arc: reverse. Glyphs stand on the left of travel, so the offset curve must be
    // above (smaller y than) the line there.
    const { cx, cy, ux, uy } = RING_DEPTH.b;
    for (let i = 0; i < n; i += 20) {
      const depth = (ring.x[i] - cx) * ux + (ring.y[i] - cy) * uy;
      if (Math.abs(depth) < 60) continue;   // near the tips the line is steep
      const [, y] = depth > 0 ? point(t.forward.d, i) : point(t.reverse.d, (n - i) % n);
      expect(y).toBeLessThan(ring.y[i]);
    }
  });
});

describe("labelPlacement", () => {
  const textLen = 300;
  const gap = 17;
  for (const phase of [0, 0.13, 0.5, 0.91]) {
    it(`trails the dot by gap at phase ${phase}`, () => {
      const p = labelPlacement(t, phase, textLen, gap);
      const dot = dotLengths(t, phase);
      const mod = (v: number, m: number) => ((v % m) + m) % m;
      // forward: the text ends gap before the dot
      expect(Math.abs(mod(dot.forward - (p.forward + textLen), t.forward.length) - gap)).toBeLessThan(1e-6);
      // reverse: the text starts gap after the dot
      expect(Math.abs(mod(p.reverse - dot.reverse, t.reverse.length) - gap)).toBeLessThan(1e-6);
      expect(p.forward).toBeGreaterThanOrEqual(0);
      expect(p.forward + textLen).toBeLessThan(2 * t.forward.length);
    });
  }

  it("puts both middles near the same stretch of the ring, behind the dot", () => {
    const p = labelPlacement(t, 0.4, textLen, gap);
    const ringDist = Math.min(Math.abs(p.forwardMid - p.reverseMid), n - Math.abs(p.forwardMid - p.reverseMid));
    expect(ringDist).toBeLessThan(n * 0.05);
  });
});

describe("flipOpacity", () => {
  const flip = ORBIT_LABEL.flip;
  it("hides both at the tips and shows one past showAbove", () => {
    expect(flipOpacity(0, 0, flip)).toEqual({ forward: 0, reverse: 0 });
    expect(flipOpacity(0.5, 0.5, flip)).toEqual({ forward: 1, reverse: 0 });
    expect(flipOpacity(-0.5, -0.5, flip)).toEqual({ forward: 0, reverse: 1 });
  });

  it("never shows both at once for the same depth", () => {
    for (let d = -1; d <= 1; d += 0.01) {
      const o = flipOpacity(d, d, flip);
      expect(o.forward > 0 && o.reverse > 0).toBe(false);
    }
  });
});

describe("orbitLabelParts", () => {
  it("picks the title by variant, and the name only on phones", () => {
    expect(orbitLabelParts("developer", false)).toEqual(["Vivian Lee", "Product Engineer", "Brisbane/Remote"]);
    expect(orbitLabelParts("designer", false)).toEqual(["Vivian Lee", "Product Designer", "Brisbane/Remote"]);
    expect(orbitLabelParts("designer", true)).toEqual(["Vivian Lee"]);
  });

  it("builds the shared tracks", () => {
    expect(orbitLabelTracks()?.n).toBe(TRACK_SAMPLES);
  });
});
