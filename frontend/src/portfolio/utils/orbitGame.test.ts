import { describe, expect, it } from "vitest";
import { buildTrack, deg, jumpAt, lapPosition, lapSeconds, normalAt, pointAt, thetaAtU, visibleRange } from "./orbitGame";

const e = { cx: 200, cy: 150, rx: 180, ry: 100 };

describe("orbit game geometry", () => {
  it("puts θ = 0 at the apex and θ = 90° at the right edge", () => {
    expect(pointAt(e, 0)).toEqual({ x: 200, y: 50 });
    const right = pointAt(e, deg(90));
    expect(right.x).toBeCloseTo(380);
    expect(right.y).toBeCloseTo(150);
  });

  it("returns unit normals pointing outward", () => {
    for (const th of [0, 0.7, 2, -1.3]) {
      const n = normalAt(e, th);
      const p = pointAt(e, th);
      expect(Math.hypot(n.x, n.y)).toBeCloseTo(1);
      expect(n.x * (p.x - e.cx) + n.y * (p.y - e.cy)).toBeGreaterThan(0);
    }
  });

  it("measures the lap close to the ellipse's perimeter", () => {
    const t = buildTrack(e);
    // Ramanujan's approximation
    const h = ((e.rx - e.ry) / (e.rx + e.ry)) ** 2;
    const perimeter = Math.PI * (e.rx + e.ry) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
    expect(t.length).toBeCloseTo(perimeter, 0);
  });

  it("maps arc length back to θ and wraps around the lap", () => {
    const t = buildTrack(e);
    expect(thetaAtU(t, 0)).toBeCloseTo(Math.PI);
    expect(thetaAtU(t, t.length / 2)).toBeCloseTo(0, 2);
    expect(thetaAtU(t, t.length + 10)).toBeCloseTo(thetaAtU(t, 10));
    expect(thetaAtU(t, -10)).toBeCloseTo(thetaAtU(t, t.length - 10));
  });

  it("finds a visible stretch that contains the apex", () => {
    const t = buildTrack(e);
    const [from, to] = visibleRange(t, { xMin: 0, xMax: 400, yMax: 120 }, 10);
    expect(from).toBeLessThan(t.length / 2);
    expect(to).toBeGreaterThan(t.length / 2);
  });

  it("is periodic and slows down only off-screen", () => {
    const t = buildTrack(e);
    const range = visibleRange(t, { xMin: 0, xMax: 400, yMax: 120 }, 10);
    const speed = { visible: 50, hidden: 400 };
    const T = lapSeconds(t, range, speed);
    expect(lapPosition(0, t, range, speed)).toEqual({ u: range[0], visible: true });
    expect(lapPosition(1.5, t, range, speed).u).toBeCloseTo(lapPosition(1.5 + T, t, range, speed).u);
    expect(lapPosition(T - 0.01, t, range, speed).visible).toBe(false);
  });

  it("jumps in a parabola that peaks halfway", () => {
    const jump = { height: 40, ms: 400 };
    expect(jumpAt(-1, jump)).toBe(0);
    expect(jumpAt(0, jump)).toBe(0);
    expect(jumpAt(200, jump)).toBe(40);
    expect(jumpAt(100, jump)).toBeCloseTo(jumpAt(300, jump));
    expect(jumpAt(400, jump)).toBe(0);
  });
});
