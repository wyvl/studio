// The hero runway's companion choreography as pure functions of scroll progress and
// measured geometry (useScrollChoreography drives them), plus where the companion rests
// once the page scrolls past the hero: the spot that covers the least visible content.
import { STAGE } from "../data/hero";
import { COMPANION, PHASE, PHONE_COMPANION, POINTER, SPIRIT_REST, SPIRIT_SHRUNK } from "../data/scroll";
import {
  angleFromDir, angleTo, centre, clamp, control, easeInOut, guideBox, lerp, lerpAngle, nudgePointer,
  onScreen, pointerBoxAt, progress, restBand, type Box, type Geom, type Point,
} from "./choreographyMath";

export type DocRect = { left: number; top: number; right: number; bottom: number; sectionIdx: number };
export type SectionSpan = { top: number; bottom: number };

// Everything the scroll position decides, for one value of p (during the hero runway).
export type Frame = {
  dockY: number;
  spirit: { shiftX: number; shiftY: number; boxScale: number; weight: number; inStage: boolean };
  c: Point;
  w: number;
  h: number;
  m: number;
  pointer: { x: number; y: number; size: number; rotate: number; opacity: number };
  hintOpacity: number;
  guide: Box;
  guideM: number;
};

export function companionFootprint(c: Point, m: number, guide: Box, pad = 12): Box {
  const x = c.x - guide.w / 2;
  const y = c.y - guide.h / 2;
  const ptr = pointerBoxAt(c, guide.w, guide.h, m);
  const left = Math.min(x, ptr.x) - pad;
  const right = Math.max(x + guide.w, ptr.x + ptr.size) + pad;
  const top = Math.min(y, ptr.y) - pad;
  const bottom = Math.max(y + guide.h, ptr.y + ptr.size) + pad;
  return { x: left, y: top, w: right - left, h: bottom - top };
}

export function overlapArea(box: Box, rects: readonly { left: number; top: number; right: number; bottom: number }[]): number {
  let area = 0;
  const bRight = box.x + box.w;
  const bBottom = box.y + box.h;
  for (const r of rects) {
    const ox = Math.max(0, Math.min(bRight, r.right) - Math.max(box.x, r.left));
    const oy = Math.max(0, Math.min(bBottom, r.bottom) - Math.max(box.y, r.top));
    area += ox * oy;
  }
  return area;
}

// Every move the companion makes outside the hero runway takes 0.5–1.3 s, longer for longer trips, along a curve.
export const CURVE_SEC = { min: 0.5, max: 1.3 } as const;
// While chasing a moving target, y settles in this share of x's time, so diagonal moves bow instead of going straight.
export const CHASE_Y_SHARE = 0.75;

export function curveDuration(dist: number, g: Geom): number {
  const diag = Math.hypot(g.vw, g.vh) || 1;
  return clamp(CURVE_SEC.min + (dist / diag) * (CURVE_SEC.max - CURVE_SEC.min), CURVE_SEC.min, CURVE_SEC.max);
}

export function measureSections(): { sections: SectionSpan[]; rects: DocRect[] } {
  const sy = window.scrollY;
  const els = document.querySelectorAll<HTMLElement>("#top, #intro, #belief, #work > section, footer");
  const sections: SectionSpan[] = [];
  const rects: DocRect[] = [];
  els.forEach((el, idx) => {
    const er = el.getBoundingClientRect();
    sections.push({ top: er.top + sy, bottom: er.bottom + sy });
    const nodes: Element[] = el.matches("footer")
      ? [el]
      : el.id === "top" || el.id === "intro"
        ? []   // pinned (sticky) content: document rects are only right at one scroll position; the sequence owns it
        : el.id === "belief"
          ? Array.from(el.querySelectorAll(":scope > div:not([aria-hidden])"))
          : Array.from(el.querySelectorAll(":scope > ul, :scope > div.rv, :scope > div:not(.rv) > *"));
    for (const node of nodes) {
      const r = node.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        rects.push({ left: r.left, top: r.top + sy, right: r.right, bottom: r.bottom + sy, sectionIdx: idx });
      }
    }
  });
  return { sections, rects };
}

// The section whose span holds the viewport's middle line (else the nearest). Index 0 is #intro.
export function activeSectionIdx(sy: number, vh: number, sections: readonly SectionSpan[]): number {
  const midDoc = sy + vh * 0.5;
  let activeIdx = 0;
  let bestDist = Infinity;
  sections.forEach((s, i) => {
    const d = midDoc >= s.top && midDoc <= s.bottom ? 0 : Math.min(Math.abs(midDoc - s.top), Math.abs(midDoc - s.bottom));
    if (d < bestDist) {
      bestDist = d;
      activeIdx = i;
    }
  });
  return activeIdx;
}

export function pickSectionSpot(
  sy: number,
  g: Geom,
  guide: Box,
  guideM: number,
  curC: Point,
  curM: number,
  sections: readonly SectionSpan[],
  rects: readonly DocRect[],
  forcePick = false,
): { c: Point; m: number; mainTarget: Point; activeIdx: number } {
  const visible = rects
    .map((r) => ({ left: r.left, top: r.top - sy, right: r.right, bottom: r.bottom - sy, sectionIdx: r.sectionIdx }))
    .filter((r) => r.bottom > 0 && r.top < g.vh);

  const activeIdx = activeSectionIdx(sy, g.vh, sections);

  const activeRects = visible.filter((r) => r.sectionIdx === activeIdx);
  const targetRects = activeRects.length > 0 ? activeRects : visible;
  let mainTarget: Point = { x: g.vw / 2, y: g.vh * 0.45 };
  let minL = Infinity;
  if (targetRects.length > 0) {
    let maxR = -Infinity, minT = Infinity, maxB = -Infinity;
    for (const r of targetRects) {
      if (r.left < minL) minL = r.left;
      if (r.right > maxR) maxR = r.right;
      if (r.top < minT) minT = r.top;
      if (r.bottom > maxB) maxB = r.bottom;
    }
    mainTarget = {
      x: clamp((minL + maxR) / 2, 0, g.vw),
      y: clamp((minT + maxB) / 2, g.vh * 0.15, g.vh * 0.85),
    };
  }

  // above phone width every spot keeps the whole box inside the 10% edge band (REST_BAND, owner 2026-12-01)
  const band = restBand(g, guide);
  const minX = g.phone ? COMPANION.gutter + g.safe.left : band.minX;
  const maxX = g.phone ? g.vw - COMPANION.gutter - g.safe.right - guide.w : Math.max(band.minX, band.maxX);
  const minY = g.phone ? COMPANION.gutter + g.safe.top : band.minY;
  const dockLimit = (gap: number) => g.vh - g.dockBottom - g.dockH - gap - guide.h;
  const bandMaxY = (v: number) => (g.phone ? v : Math.min(v, Math.max(band.minY, band.maxY)));
  const bottomY = Math.max(minY, bandMaxY(dockLimit(COMPANION.dockGap * g.s)));
  const lowY = Math.max(minY, bandMaxY(dockLimit(COMPANION.gutter)));
  const midY = clamp(g.vh * 0.5 - guide.h / 2, minY, lowY);

  // Cursor side is always determined by which half of the screen the character is on.
  const mirrorForX = (cx: number) => (cx > g.vw / 2 ? 1 : 0);

  const defC = centre(guide);
  // phones: the bottom-right guide spot is home; any other spot costs PHONE_COMPANION.leaveArea
  const away = (c: Point) => (g.phone && Math.hypot(c.x - defC.x, c.y - defC.y) >= 4 ? PHONE_COMPANION.leaveArea : 0);

  // Keep current spot if it has zero overlap with visible content (unless transitioning out of #intro);
  // on phones only while it is home, so it returns to the bottom right once that is clear
  const curExpectedM = mirrorForX(curC.x);
  if (
    !forcePick && curM === curExpectedM && away(curC) === 0 &&
    overlapArea(companionFootprint(curC, curM, guide), visible) === 0
  ) {
    return { c: curC, m: curM, mainTarget, activeIdx };
  }

  const stageLeft = Math.max(g.stage.left, minX);
  const xSpots: number[] = g.phone
    ? [maxX, minX]
    : [stageLeft, ...(Math.abs(stageLeft - minX) > 4 ? [minX] : []), maxX];
  const ySpots = [bottomY, minY, midY, lowY];

  let best = { c: curC, m: curExpectedM, score: Infinity };
  for (const x of xSpots) {
    for (const y of ySpots) {
      const c = { x: x + guide.w / 2, y: y + guide.h / 2 };
      const m = mirrorForX(c.x);
      const area = overlapArea(companionFootprint(c, m, guide), visible);
      const dist = Math.hypot(c.x - curC.x, c.y - curC.y);
      const isDefault = Math.hypot(c.x - defC.x, c.y - defC.y) < 4 && m === guideM ? 0 : 1;
      const score = area + away(c) + dist * 0.01 + isDefault * 10;
      if (score < best.score) best = { c, m, score };
    }
  }

  return { c: best.c, m: best.m, mainTarget, activeIdx };
}

export function moveStartFor(g: Geom, shrinkEnd: number, travel: number): number {
  const dockPShrink = travel > 0 ? clamp((shrinkEnd - g.dockTop - g.dockH) / travel) : 0;
  return Math.min(dockPShrink * PHASE.dock[1], PHASE.dock[1] * 0.7);
}

// The whole choreography as a pure function of p (plus optional timed relocation progress), so scrolling back retraces it.
export function choreograph(p: number, g: Geom, relOverride = 0): Frame {
  const travel = Math.max(0, g.vh - g.dockTop - g.dockH - g.dockBottom);
  const dockP = progress(p, PHASE.dock);
  const dockY = dockP * travel;
  const dockBottomY = g.dockTop + dockY + g.dockH;
  const dockCenterY = g.dockTop + dockY + g.dockH / 2;

  const rest = onScreen(g, SPIRIT_REST);
  const shrunk = onScreen(g, SPIRIT_SHRUNK);
  const restCentre = centre(rest);
  const docked = p >= PHASE.dock[1];

  // shrinks from "dock bottom meets the spirit's top" to "dock centre meets the spirit's centre"
  const shrinkStart = Math.max(rest.y, g.dockTop + g.dockH);
  const shrinkEnd = restCentre.y + g.dockH / 2;
  const shrinkT = docked ? 1 : easeInOut(shrinkEnd > shrinkStart ? clamp((dockBottomY - shrinkStart) / (shrinkEnd - shrinkStart)) : +(dockBottomY >= shrinkEnd));
  const pointerOpacity = docked ? 1 : clamp((dockCenterY - restCentre.y) / POINTER.fadeBand);

  // start moving as soon as the shrink finishes (while the dock is still moving toward the bottom)
  const moveStart = moveStartFor(g, shrinkEnd, travel);

  const guide = guideBox(g);
  const relT = easeInOut(Math.max(progress(p, [moveStart, PHASE.relocateEnd]), relOverride));
  const a = centre(shrunk);
  const b = centre(guide);

  let c: Point;
  let dir: Point = { x: 0, y: 0 };
  if (relT > 0) {
    const stageCentre = { x: g.stage.left + (STAGE.width * g.s) / 2, y: g.stage.top + (STAGE.height * g.s) / 2 };
    const rx0 = a.x - stageCentre.x;
    const ry0 = a.y - stageCentre.y;
    const radius = Math.hypot(rx0, ry0);
    const theta0 = Math.atan2(ry0, rx0);
    const cs = PHASE.circleShare;

    if (relT <= cs) {
      // First circle around the hero stage counter-clockwise
      const t = relT / cs;
      const theta = theta0 - 2 * Math.PI * t;
      c = {
        x: stageCentre.x + radius * Math.cos(theta),
        y: stageCentre.y + radius * Math.sin(theta),
      };
      dir = { x: Math.sin(theta), y: -Math.cos(theta) };
    } else {
      // Smoothly exit the circle along a cubic Bézier to the guide corner
      const t = (relT - cs) / (1 - cs);
      const t0 = { x: Math.sin(theta0), y: -Math.cos(theta0) };
      const dist = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const p1 = { x: a.x + t0.x * dist * 0.4, y: a.y + t0.y * dist * 0.4 };
      const p2 = control(g, a, b, guide);
      const mt = 1 - t;
      c = {
        x: mt ** 3 * a.x + 3 * mt ** 2 * t * p1.x + 3 * mt * t ** 2 * p2.x + t ** 3 * b.x,
        y: mt ** 3 * a.y + 3 * mt ** 2 * t * p1.y + 3 * mt * t ** 2 * p2.y + t ** 3 * b.y,
      };
      dir = {
        x: 3 * mt ** 2 * (p1.x - a.x) + 6 * mt * t * (p2.x - p1.x) + 3 * t ** 2 * (b.x - p2.x),
        y: 3 * mt ** 2 * (p1.y - a.y) + 6 * mt * t * (p2.y - p1.y) + 3 * t ** 2 * (b.y - p2.y),
      };
    }

    c = {
      x: clamp(c.x, COMPANION.gutter + g.safe.left + guide.w / 2, g.vw - COMPANION.gutter - g.safe.right - guide.w / 2),
      y: clamp(c.y, COMPANION.gutter + g.safe.top + guide.h / 2, g.vh - g.dockBottom - g.dockH - COMPANION.gutter - guide.h / 2),
    };
  } else {
    c = { x: lerp(restCentre.x, a.x, shrinkT), y: lerp(restCentre.y, a.y, shrinkT) };
  }
  const w = lerp(lerp(rest.w, shrunk.w, shrinkT), guide.w, relT);
  const h = lerp(lerp(rest.h, shrunk.h, shrinkT), guide.h, relT);

  // the pointer sits right of the spirit on the left half of the screen, and left of it on the right half
  const mirror = guide.x + guide.w / 2 > g.vw / 2 ? 1 : 0;
  const m = mirror * relT;

  const ptr = pointerBoxAt(c, w, h, m);
  const stageCentre = { x: g.stage.left + (STAGE.width * g.s) / 2, y: g.stage.top + (STAGE.height * g.s) / 2 };
  const mainAngle = angleTo({ x: ptr.x + ptr.size / 2, y: ptr.y + ptr.size / 2 }, stageCentre);
  const moveAngle = angleFromDir(dir.x, dir.y);
  // Point along movement direction while moving (0 < relT < 1); else point toward main content
  const moveBlend = relT > 0 && relT < 1 ? Math.min(clamp(relT / 0.08), clamp((1 - relT) / 0.08)) : 0;
  const pointerRotate = lerpAngle(mainAngle, moveAngle, moveBlend);
  const nudgedPtr = nudgePointer(ptr, w, pointerRotate);

  return {
    dockY,
    spirit: {
      shiftX: (c.x - g.stage.left) / g.s - (SPIRIT_REST.left + SPIRIT_REST.width / 2),
      shiftY: (c.y - g.stage.top) / g.s - (SPIRIT_REST.top + SPIRIT_REST.height / 2),
      boxScale: w / g.s / SPIRIT_REST.width,
      weight: 1 - shrinkT,
      inStage: p < moveStart,
    },
    c,
    w,
    h,
    m,
    pointer: {
      x: nudgedPtr.x,
      y: nudgedPtr.y,
      size: nudgedPtr.size,
      rotate: pointerRotate,
      opacity: pointerOpacity,
    },
    hintOpacity: 1 - clamp(dockP / 0.15),
    guide,
    guideM: mirror,
  };
}
