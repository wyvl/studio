// Pure helpers for useScrollChoreography's section mode (past the hero runway): the curve the companion takes between
// resting spots, and where its pointer aims. No React, no DOM.
import { COMPANION } from "../data/scroll";
import {
  angleFromDir, angleTo, clamp, lerpAngle, nudgePointer, pointerBoxAt, type Box, type Geom, type Point,
} from "./choreographyMath";

// The control point of the curve from one resting spot to the next: off the chord's midpoint by 28% of its length,
// on the upper side, clamped so the companion stays inside the gutters, the safe areas and above the dock.
export function spotControl(g: Geom, guide: Box, from: Point, to: Point): Point {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy) || 1;
  const bulge = 0.28 * dist;
  const nx = dy / dist;
  const ny = -dx / dist;
  const sign = ny <= 0 ? 1 : -1;
  const minX = COMPANION.gutter + g.safe.left + guide.w / 2;
  const maxX = g.vw - COMPANION.gutter - g.safe.right - guide.w / 2;
  const minY = COMPANION.gutter + g.safe.top + guide.h / 2;
  const maxY = g.vh - g.dockBottom - g.dockH - COMPANION.gutter - guide.h / 2;
  return {
    x: clamp((from.x + to.x) / 2 + nx * bulge * sign, minX, maxX),
    y: clamp((from.y + to.y) / 2 + ny * bulge * sign, minY, maxY),
  };
}

// A point on the quadratic Bézier a → ctl → b at t.
export function quadraticAt(a: Point, ctl: Point, b: Point, t: number): Point {
  const mt = 1 - t;
  return { x: mt * mt * a.x + 2 * mt * t * ctl.x + t * t * b.x, y: mt * mt * a.y + 2 * mt * t * ctl.y + t * t * b.y };
}

// The pointer in section mode: it aims at the section's main content, and swings toward the direction of travel as
// the companion speeds up past 20 px/s (fully at 140 px/s).
export function sectionPointer(c: Point, m: number, guide: { w: number; h: number }, aim: Point, velocity: Point) {
  const ptr = pointerBoxAt(c, guide.w, guide.h, m);
  const mainAngle = angleTo({ x: ptr.x + ptr.size / 2, y: ptr.y + ptr.size / 2 }, aim);
  const speed = Math.hypot(velocity.x, velocity.y);
  const rotate = speed > 20
    ? lerpAngle(mainAngle, angleFromDir(velocity.x, velocity.y), clamp((speed - 20) / 120))
    : mainAngle;
  return { ...nudgePointer(ptr, guide.w, rotate), rotate };
}
