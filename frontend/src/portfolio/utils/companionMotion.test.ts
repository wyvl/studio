import { describe, expect, it } from "vitest";
import { angleFromDir, angleTo, guideBox, pointerBoxAt, type Geom } from "./choreographyMath";
import { quadraticAt, sectionPointer, spotControl } from "./companionMotion";

const g: Geom = {
  vw: 1440, vh: 900, stage: { left: 160, top: 0 }, s: 1, dockTop: 820, dockH: 64, dockBottom: 16,
  safe: { top: 0, right: 0, left: 0 }, phone: false,
};
const guide = guideBox(g);

describe("quadraticAt", () => {
  it("starts at a, ends at b and is pulled toward the control point", () => {
    const a = { x: 0, y: 0 };
    const b = { x: 100, y: 0 };
    const ctl = { x: 50, y: -100 };
    expect(quadraticAt(a, ctl, b, 0)).toEqual(a);
    expect(quadraticAt(a, ctl, b, 1)).toEqual(b);
    expect(quadraticAt(a, ctl, b, 0.5)).toEqual({ x: 50, y: -50 });
  });
});

describe("spotControl", () => {
  it("bulges upward off a horizontal move", () => {
    const ctl = spotControl(g, guide, { x: 400, y: 500 }, { x: 900, y: 500 });
    expect(ctl.x).toBeCloseTo(650);
    expect(ctl.y).toBeLessThan(500);
  });

  it("keeps the companion on screen and above the dock", () => {
    const ctl = spotControl(g, guide, { x: 10, y: 10 }, { x: 1430, y: 10 });
    expect(ctl.y - guide.h / 2).toBeGreaterThanOrEqual(0);
    const low = spotControl(g, guide, { x: 1430, y: 880 }, { x: 10, y: 880 });
    expect(low.y + guide.h / 2).toBeLessThanOrEqual(g.vh - g.dockBottom - g.dockH);
  });
});

describe("sectionPointer", () => {
  const c = { x: 600, y: 400 };
  const aim = { x: 900, y: 200 };

  it("aims at the content while the companion is (nearly) still", () => {
    const ptr = pointerBoxAt(c, guide.w, guide.h, 0);
    const expected = angleTo({ x: ptr.x + ptr.size / 2, y: ptr.y + ptr.size / 2 }, aim);
    expect(sectionPointer(c, 0, guide, aim, { x: 10, y: 0 }).rotate).toBeCloseTo(expected);
  });

  it("points along the direction of travel at speed", () => {
    expect(sectionPointer(c, 0, guide, aim, { x: 0, y: 500 }).rotate).toBeCloseTo(angleFromDir(0, 500));
  });
});
