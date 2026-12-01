// Pure geometry shared by the portfolio's scroll choreographies: the hero + companion (useScrollChoreography,
// companionPath) and the intro → portfolio sequence (introSequence, folderSpill). No React, no DOM: every function is
// a pure function of its inputs, so scrolling back retraces the same path.
//
// This file holds the primitives (easing, interpolation, angles) and the companion's resting geometry.
import { COMPANION, POINTER, RELOCATE_ARC, REST_BAND, SPIRIT_SHRUNK } from "../data/scroll";

export type Geom = {
  vh: number;
  vw: number;
  stage: { left: number; top: number };
  s: number;
  dockTop: number;
  dockH: number;
  dockBottom: number;
  safe: { top: number; right: number; left: number };
  phone: boolean;
};

export type Box = { x: number; y: number; w: number; h: number };
export type Point = { x: number; y: number };

export const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const progress = (v: number, [from, to]: readonly [number, number]) => clamp((v - from) / (to - from));
export const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
export const easeOut = (t: number) => 1 - (1 - t) ** 2;
export const centre = (b: Box): Point => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
export const lerpPt = (a: Point, b: Point, t: number): Point => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });

// Unrotated CursorArrow points top-left (-135deg); align it with the vector from `from` to `to` (or a direction).
export const angleFromDir = (dx: number, dy: number) => (Math.atan2(dy, dx) * 180) / Math.PI + 135;
export const angleTo = (from: Point, to: Point) => angleFromDir(to.x - from.x, to.y - from.y);

export function dirFromAngle(deg: number): Point {
  const rad = ((deg - 135) * Math.PI) / 180;
  return { x: Math.cos(rad), y: Math.sin(rad) };
}

export function nudgePointer(ptr: { x: number; y: number; size: number }, w: number, rotate: number) {
  const k = w / SPIRIT_SHRUNK.width;
  const d = dirFromAngle(rotate);
  const offset = POINTER.nudge * k;
  return { x: ptr.x + d.x * offset, y: ptr.y + d.y * offset, size: ptr.size };
}

export function lerpAngle(a: number, b: number, t: number): number {
  const diff = ((((b - a) % 360) + 540) % 360) - 180;
  return a + diff * t;
}

export function pointerBoxAt(c: Point, w: number, h: number, m: number) {
  const k = w / SPIRIT_SHRUNK.width;
  const left = POINTER.dx * k;
  const size = POINTER.box * k;
  const x = lerp(c.x - w / 2 + left, c.x + w / 2 - left - size, m);
  const y = c.y - h / 2 + POINTER.dy * k;
  return { x, y, size };
}

// A stage-px box on screen.
export function onScreen(g: Geom, b: { left: number; top: number; width: number; height: number }): Box {
  return { x: g.stage.left + b.left * g.s, y: g.stage.top + b.top * g.s, w: b.width * g.s, h: b.height * g.s };
}

// The allowed top-left range for a resting box of size `box`: above phone width the 10%–90% band of the viewport
// (REST_BAND; centred if the band is narrower than the box), on phones the gutter and safe areas.
export type BandGeom = Pick<Geom, "vw" | "vh" | "safe" | "phone">;
export function restBand(g: BandGeom, box: { w: number; h: number }) {
  if (g.phone) {
    return {
      minX: COMPANION.gutter + g.safe.left,
      maxX: g.vw - COMPANION.gutter - g.safe.right - box.w,
      minY: COMPANION.gutter + g.safe.top,
      maxY: g.vh - COMPANION.gutter - box.h,
    };
  }
  const e = REST_BAND.edge;
  const axis = (len: number, size: number) => {
    const lo = Math.max(e * len, 0);
    const hi = (1 - e) * len - size;
    return hi >= lo ? [lo, hi] : [(len - size) / 2, (len - size) / 2];
  };
  const [minX, maxX] = axis(g.vw, box.w);
  const [minY, maxY] = axis(g.vh, box.h);
  return { minX: Math.max(minX, g.safe.left), maxX, minY: Math.max(minY, g.safe.top), maxY };
}

// A box's centre, moved the least so that the whole box rests inside restBand (above phone width only).
export function clampToRestBand(c: Point, box: { w: number; h: number }, g: BandGeom): Point {
  if (g.phone) return c;
  const b = restBand(g, box);
  return {
    x: clamp(c.x - box.w / 2, b.minX, Math.max(b.minX, b.maxX)) + box.w / 2,
    y: clamp(c.y - box.h / 2, b.minY, Math.max(b.minY, b.maxY)) + box.h / 2,
  };
}
export const bandBox = (b: Box, g: Geom): Box => {
  const c = clampToRestBand({ x: b.x + b.w / 2, y: b.y + b.h / 2 }, b, g);
  return { ...b, x: c.x - b.w / 2, y: c.y - b.h / 2 };
};

// Where the companion settles above the bottom dock: left-aligned with the stage, or on phones at the right edge.
// Above phone width it is kept inside the 10% edge band.
export function guideBox(g: Geom): Box {
  const w = Math.max(SPIRIT_SHRUNK.width * g.s, COMPANION.minWidth);
  const h = (w * SPIRIT_SHRUNK.height) / SPIRIT_SHRUNK.width;
  const bottom = g.vh - g.dockBottom - g.dockH - COMPANION.dockGap * g.s;
  const x = g.phone
    ? g.vw - COMPANION.gutter - g.safe.right - w
    : Math.max(g.stage.left, COMPANION.gutter + g.safe.left);
  return bandBox({ x, y: Math.max(bottom - h, COMPANION.gutter), w, h }, g);
}

// The arc's control point: off the chord's midpoint, perpendicular to it, clamped so the box stays on screen.
export function control(g: Geom, a: Point, b: Point, guide: Box): Point {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const off = RELOCATE_ARC.bulge * len;
  const ctl = {
    x: clamp((a.x + b.x) / 2 + (dy / len) * off, COMPANION.gutter + guide.w / 2, g.vw - COMPANION.gutter - guide.w / 2),
    y: clamp((a.y + b.y) / 2 + (-dx / len) * off, COMPANION.gutter + guide.h / 2, g.vh - g.dockBottom - g.dockH - guide.h / 2),
  };
  return clampToRestBand(ctl, guide, g);
}

// A quadratic Bézier from a to b through control()'s point, at t.
export function arc(g: Geom, guide: Box, a: Point, b: Point, t: number): Point {
  const ctl = control(g, a, b, guide);
  const mt = 1 - t;
  return { x: mt * mt * a.x + 2 * mt * t * ctl.x + t * t * b.x, y: mt * mt * a.y + 2 * mt * t * ctl.y + t * t * b.y };
}
