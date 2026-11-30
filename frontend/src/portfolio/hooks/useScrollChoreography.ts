import { useEffect, useRef, useState, type RefObject } from "react";
import { animate, useMotionValue, useMotionValueEvent, useScroll, useTransform, type MotionValue } from "motion/react";
import { STAGE } from "../data/hero";
import {
  COMPANION, PHASE, PHONE_COMPANION, POINTER, REDUCED_CROSSFADE_MS, SEQ_COMPANION, SEQ_K, SPIRIT_REST, SPIRIT_SHRUNK,
} from "../data/scroll";
import {
  angleFromDir, angleTo, arc, centre, clamp, companionAt, control, easeInOut, guideBox, lerp, lerpAngle, nudgePointer,
  onScreen, pointerBoxAt, progress, restBand, type Box, type Geom, type Point, type SceneGeom,
} from "../utils/choreographyMath";

type DocRect = { left: number; top: number; right: number; bottom: number; sectionIdx: number };
type SectionSpan = { top: number; bottom: number };

// Everything the scroll position decides, for one value of p (during the hero runway).
type Frame = {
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

export type SpiritScroll = {
  shift: { x: MotionValue<number>; y: MotionValue<number> };
  boxScale: MotionValue<number>;
  parallaxWeight: MotionValue<number>;
  depthWeight: MotionValue<number>;
  visibility: MotionValue<string>;
  opacity: MotionValue<number>;
};

export type PointerBox = {
  x: MotionValue<number>;
  y: MotionValue<number>;
  size: MotionValue<number>;
  rotate: MotionValue<number>;
  opacity: MotionValue<number>;
};

function companionFootprint(c: Point, m: number, guide: Box, pad = 12): Box {
  const x = c.x - guide.w / 2;
  const y = c.y - guide.h / 2;
  const ptr = pointerBoxAt(c, guide.w, guide.h, m);
  const left = Math.min(x, ptr.x) - pad;
  const right = Math.max(x + guide.w, ptr.x + ptr.size) + pad;
  const top = Math.min(y, ptr.y) - pad;
  const bottom = Math.max(y + guide.h, ptr.y + ptr.size) + pad;
  return { x: left, y: top, w: right - left, h: bottom - top };
}

function overlapArea(box: Box, rects: readonly { left: number; top: number; right: number; bottom: number }[]): number {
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
const CURVE_SEC = { min: 0.5, max: 1.3 } as const;
// While chasing a moving target, y settles in this share of x's time, so diagonal moves bow instead of going straight.
const CHASE_Y_SHARE = 0.75;

function curveDuration(dist: number, g: Geom): number {
  const diag = Math.hypot(g.vw, g.vh) || 1;
  return clamp(CURVE_SEC.min + (dist / diag) * (CURVE_SEC.max - CURVE_SEC.min), CURVE_SEC.min, CURVE_SEC.max);
}

function measureSections(): { sections: SectionSpan[]; rects: DocRect[] } {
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
function activeSectionIdx(sy: number, vh: number, sections: readonly SectionSpan[]): number {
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

function pickSectionSpot(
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

function moveStartFor(g: Geom, shrinkEnd: number, travel: number): number {
  const dockPShrink = travel > 0 ? clamp((shrinkEnd - g.dockTop - g.dockH) / travel) : 0;
  return Math.min(dockPShrink * PHASE.dock[1], PHASE.dock[1] * 0.7);
}

// The whole choreography as a pure function of p (plus optional timed relocation progress), so scrolling back retraces it.
function choreograph(p: number, g: Geom, relOverride = 0): Frame {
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

const px = (el: Element, prop: string) => parseFloat(getComputedStyle(el).getPropertyValue(prop)) || 0;

// The intro → portfolio sequence (usePortfolioSequence): it owns the companion while #intro is the active section.
export type SequenceLink = {
  pp: MotionValue<number>;
  ppAt: (scrollY: number) => number;
  scene: MotionValue<SceneGeom | null>;
};

// the pointer's box relative to the companion's centre, so it stays attached while the companion lags its target
type SeqPointer = { dx: number; dy: number; size: number; rotate: number };

type Refs = {
  section: RefObject<HTMLElement | null>;
  pinned: RefObject<HTMLDivElement | null>;
  stage: RefObject<HTMLDivElement | null>;
  dock: RefObject<HTMLElement | null>;
  host: RefObject<HTMLDivElement | null>;   // carries --safe-top/right/left
};

// The only scroll → motion mapping on /new. Outputs are motion values; nothing re-renders on scroll, except
// one boolean when reduced motion snaps between its two states.
export default function useScrollChoreography(refs: Refs, reduced: boolean, seq: SequenceLink) {
  const { scrollYProgress, scrollY } = useScroll({ target: refs.section, offset: ["start start", "end end"] });
  const geom = useMotionValue<Geom | null>(null);
  const fade = useMotionValue(1);   // reduced motion: the crossfade at each snap
  const [snapped, setSnapped] = useState(false);
  const [introReady, setIntroReady] = useState(false);
  // the dock sits at the bottom (p >= PHASE.dock[1]); read by the sound toggle, which shares the top-left corner below 1024px
  const [docked, setDocked] = useState(false);
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;

  const sectionLayoutRef = useRef<{ sections: SectionSpan[]; rects: DocRect[] }>({ sections: [], rects: [] });
  const relTimed = useMotionValue(0);
  const dockedRef = useRef(false);
  const relAnimRef = useRef<{ stop: () => void } | null>(null);
  const curveT = useMotionValue(0);
  const posX = useMotionValue(0);
  const posY = useMotionValue(0);
  const mirrorM = useMotionValue(0);
  const mainTarget = useMotionValue<Point>({ x: 0, y: 0 });
  const sectionStateRef = useRef<{
    active: boolean;
    targetC: Point;
    targetM: number;
    anims: { stop: () => void }[];
  }>({ active: false, targetC: { x: 0, y: 0 }, targetM: 0, anims: [] });

  // Sequence ownership: the companion position it blends from on entry, and the pointer it dictates.
  const seqBlend = useMotionValue(1);
  const seqPointer = useMotionValue<SeqPointer | null>(null);
  const seqStateRef = useRef<{ owns: boolean; from: { c: Point; m: number; rotate: number }; anim: { stop: () => void } | null }>(
    { owns: false, from: { c: { x: 0, y: 0 }, m: 0, rotate: SEQ_COMPANION.restRotate }, anim: null },
  );
  const lastRotateRef = useRef<number>(SEQ_COMPANION.restRotate);
  // where the companion was last drawn (any mode), so every hand-off starts from what is on screen
  const lastShownRef = useRef<{ c: Point; m: number }>({ c: { x: 0, y: 0 }, m: 0 });
  // the sequence's chase target, so an unchanged target doesn't restart the springs
  const chaseRef = useRef<{ x: number; y: number; m: number } | null>(null);
  // section mode → hero runway: curve from where the companion was onto the runway's (scroll-driven) path
  const handoff = useMotionValue(1);
  const handoffRef = useRef<{ from: { c: Point; m: number }; anim: { stop: () => void } | null }>(
    { from: { c: { x: 0, y: 0 }, m: 0 }, anim: null },
  );

  const stopHandoff = () => {
    handoffRef.current.anim?.stop();
    handoffRef.current.anim = null;
    handoff.set(1);
  };

  const leaveSequence = () => {
    const ss = seqStateRef.current;
    if (!ss.owns) return;
    ss.owns = false;
    ss.anim?.stop();
    ss.anim = null;
    seqPointer.set(null);
  };

  // While #intro is active, the companion follows companionAt(pp). On entry it curves in from wherever it was
  // (curveDuration; instant on the first measure and under reduced motion), then chases the scrubbed target with
  // springs, so a jumpy scroll (mouse-wheel steps) never makes it jump: it trails by 0.5–1.3 s.
  const followSequence = (snap: boolean, g: Geom, sg: SceneGeom) => {
    const ss = seqStateRef.current;
    const st = sectionStateRef.current;
    const raw = seq.ppAt(scrollY.get());
    const instant = snap || reducedRef.current;
    const pp = reducedRef.current ? (raw >= SEQ_K.k1 ? 1 : 0) : raw;
    const target = companionAt(pp, sg, g);
    if (!ss.owns) {
      ss.owns = true;
      stopSectionAnims();
      ss.from = { c: { x: posX.get(), y: posY.get() }, m: mirrorM.get(), rotate: lastRotateRef.current };
      ss.anim?.stop();
      setIntroReady(true);
      if (instant) {
        seqBlend.set(1);
      } else {
        seqBlend.set(0);
        const dist = Math.hypot(target.c.x - ss.from.c.x, target.c.y - ss.from.c.y);
        ss.anim = animate(seqBlend, 1, {
          duration: curveDuration(dist, g),
          ease: "easeInOut",
          onUpdate: () => syncRef.current(false),
        });
      }
    }
    const t = seqBlend.get();
    if (t < 1) {
      place(arc(g, guideBox(g), ss.from.c, target.c, easeInOut(t)), lerp(ss.from.m, target.m, t));
    } else if (instant) {
      place(target.c, target.m);
    } else {
      chase(g, target.c, target.m);
    }
    seqPointer.set({
      dx: target.pointer.x - target.c.x,
      dy: target.pointer.y - target.c.y,
      size: target.pointer.size,
      rotate: lerpAngle(ss.from.rotate, target.pointer.rotate, t),
    });
    st.targetC = target.c;
    st.targetM = target.m;
  };

  const stopSectionAnims = () => {
    for (const a of sectionStateRef.current.anims) a.stop();
    sectionStateRef.current.anims = [];
    chaseRef.current = null;
  };

  const place = (c: Point, m: number) => {
    stopSectionAnims();
    posX.set(c.x);
    posY.set(c.y);
    mirrorM.set(m);
  };

  // Spring toward a moving target, keeping the current velocity on every retarget (no kinks, no jumps).
  const chase = (g: Geom, c: Point, m: number) => {
    const prev = chaseRef.current;
    if (prev && Math.abs(prev.x - c.x) < 0.5 && Math.abs(prev.y - c.y) < 0.5 && Math.abs(prev.m - m) < 0.001) return;
    const sec = curveDuration(Math.hypot(c.x - posX.get(), c.y - posY.get()), g);
    stopSectionAnims();
    const spring = (visualDuration: number) => ({ type: "spring" as const, visualDuration, bounce: 0 });
    sectionStateRef.current.anims = [
      animate(posX, c.x, spring(sec)),
      animate(posY, c.y, spring(sec * CHASE_Y_SHARE)),
      animate(mirrorM, m, spring(sec)),
    ];
    chaseRef.current = { x: c.x, y: c.y, m };
  };

  const animateToSpot = (g: Geom, guide: Box, targetC: Point, targetM: number, snap: boolean) => {
    const st = sectionStateRef.current;
    const startC = { x: posX.get(), y: posY.get() };
    const startM = mirrorM.get();
    st.targetC = targetC;
    st.targetM = targetM;
    stopSectionAnims();
    if (snap || reducedRef.current) {
      place(targetC, targetM);
      return;
    }
    const dx = targetC.x - startC.x;
    const dy = targetC.y - startC.y;
    const dist = Math.hypot(dx, dy) || 1;
    const bulge = 0.28 * dist;
    const nx = dy / dist;
    const ny = -dx / dist;
    const sign = ny <= 0 ? 1 : -1;
    const minX = COMPANION.gutter + g.safe.left + guide.w / 2;
    const maxX = g.vw - COMPANION.gutter - g.safe.right - guide.w / 2;
    const minY = COMPANION.gutter + g.safe.top + guide.h / 2;
    const maxY = g.vh - g.dockBottom - g.dockH - COMPANION.gutter - guide.h / 2;
    const ctrlC = {
      x: clamp((startC.x + targetC.x) / 2 + nx * bulge * sign, minX, maxX),
      y: clamp((startC.y + targetC.y) / 2 + ny * bulge * sign, minY, maxY),
    };
    curveT.set(0);
    st.anims = [
      animate(curveT, 1, {
        duration: curveDuration(dist, g),
        ease: "easeInOut",
        onUpdate: (t) => {
          const mt = 1 - t;
          posX.set(mt * mt * startC.x + 2 * mt * t * ctrlC.x + t * t * targetC.x);
          posY.set(mt * mt * startC.y + 2 * mt * t * ctrlC.y + t * t * targetC.y);
          mirrorM.set(lerp(startM, targetM, t));
        },
      }),
    ];
  };

  // The runway frame's companion, or (mid hand-off) a curve from where it was onto that frame's position.
  const handoffAt = (g: Geom, fr: Frame): { c: Point; m: number } => {
    const h = handoff.get();
    if (h >= 1) return { c: fr.c, m: fr.m };
    const { from } = handoffRef.current;
    return { c: arc(g, fr.guide, from.c, fr.c, easeInOut(h)), m: lerp(from.m, fr.m, h) };
  };

  const syncSectionPosition = (snap: boolean) => {
    const g = geom.get();
    if (!g) return;
    const p = scrollYProgress.get();
    const st = sectionStateRef.current;

    if (p < 1) {
      leaveSequence();
      const fr = choreograph(reducedRef.current ? (snapped ? 1 : 0) : p, g, reducedRef.current ? 0 : relTimed.get());
      if (st.active) {
        stopSectionAnims();
        st.active = false;
        setIntroReady(false);
        // scrolled back into the hero runway: curve from where the companion is onto the runway's path
        const from = lastShownRef.current;
        const dist = Math.hypot(fr.c.x - from.c.x, fr.c.y - from.c.y);
        handoffRef.current.anim?.stop();
        if (!snap && !reducedRef.current && dist > 1) {
          handoffRef.current.from = { c: { ...from.c }, m: from.m };
          handoff.set(0);
          handoffRef.current.anim = animate(handoff, 1, { duration: curveDuration(dist, g), ease: "easeInOut" });
        } else {
          handoff.set(1);
        }
      }
      const shown = handoffAt(g, fr);
      posX.set(shown.c.x);
      posY.set(shown.c.y);
      mirrorM.set(shown.m);
      return;
    }

    const guide = guideBox(g);
    const guideM = guide.x + guide.w / 2 > g.vw / 2 ? 1 : 0;

    if (!st.active) {
      st.active = true;
      if (snap) {
        st.targetC = centre(guide);
        st.targetM = guideM;
        posX.set(st.targetC.x);
        posY.set(st.targetC.y);
        mirrorM.set(st.targetM);
      } else {
        // carry on from what is on screen (the runway frame, or a hand-off still in flight)
        stopHandoff();
        const { c, m } = lastShownRef.current;
        place(c, m);
        st.targetC = { ...c };
        st.targetM = m;
      }
    }

    const { sections, rects } = sectionLayoutRef.current;
    const sg = seq.scene.get();
    const activeIdx = sections.length > 0 ? activeSectionIdx(scrollY.get(), g.vh, sections) : -1;
    // #top is index 0: while it still owns the viewport middle, curve back to the hero's settled guideBox
    if (activeIdx === 0) {
      leaveSequence();
      const targetC = centre(guide);
      if (Math.hypot(targetC.x - st.targetC.x, targetC.y - st.targetC.y) > 1 || guideM !== st.targetM) {
        animateToSpot(g, guide, targetC, guideM, snap);
      }
      return;
    }
    if (sg && activeIdx === 1) {
      followSequence(snap, g, sg);
      return;
    }
    const justLeftSeq = seqStateRef.current.owns;
    leaveSequence();

    const picked = pickSectionSpot(scrollY.get(), g, guide, guideM, st.targetC, st.targetM, sections, rects, justLeftSeq);
    mainTarget.set(picked.mainTarget);

    const moved = Math.hypot(picked.c.x - st.targetC.x, picked.c.y - st.targetC.y) > 1 || picked.m !== st.targetM;
    if (moved) {
      animateToSpot(g, guide, picked.c, picked.m, snap);
      if (snap || reducedRef.current) setIntroReady(true);
    } else if (snap) {
      place(st.targetC, st.targetM);
      setIntroReady(true);
    } else if (st.anims.length === 0) {
      setIntroReady(true);
    }
  };

  const syncRef = useRef(syncSectionPosition);
  syncRef.current = syncSectionPosition;

  useEffect(() => {
    const { section, pinned, stage, dock, host } = refs;
    const measure = () => {
      const pin = pinned.current;
      const stg = stage.current;
      const dk = dock.current;
      const hst = host.current;
      if (!pin || !stg || !dk || !hst || !section.current) return;
      const pinRect = pin.getBoundingClientRect();
      const stageRect = stg.getBoundingClientRect();
      const vw = document.documentElement.clientWidth;
      const isInitial = !geom.get();
      geom.set({
        vh: Math.min(pin.clientHeight, window.innerHeight),
        vw,
        stage: { left: stageRect.left - pinRect.left, top: stageRect.top - pinRect.top },
        s: stageRect.width / STAGE.width,
        dockTop: dk.offsetTop,
        dockH: dk.offsetHeight,
        dockBottom: px(dk, "--dock-bottom"),
        safe: { top: px(hst, "--safe-top"), right: px(hst, "--safe-right"), left: px(hst, "--safe-left") },
        phone: vw <= COMPANION.phoneMax,
      });
      sectionLayoutRef.current = measureSections();
      syncRef.current(isInitial);
    };
    measure();
    const seqState = seqStateRef.current;
    const handoffState = handoffRef.current;
    // the stage's size changes only through its transform scale, which no ResizeObserver sees
    const observer = new ResizeObserver(measure);
    if (refs.pinned.current) observer.observe(refs.pinned.current);
    const work = document.getElementById("work");
    if (work) observer.observe(work);
    window.addEventListener("resize", measure);
    window.visualViewport?.addEventListener("resize", measure);
    let alive = true;
    document.fonts.ready.then(() => alive && measure());
    return () => {
      alive = false;
      stopSectionAnims();
      relAnimRef.current?.stop();
      seqState.anim?.stop();
      handoffState.anim?.stop();
      observer.disconnect();
      window.removeEventListener("resize", measure);
      window.visualViewport?.removeEventListener("resize", measure);
    };
  }, [refs, geom]);

  useMotionValueEvent(scrollY, "change", () => {
    syncSectionPosition(false);
  });
  // the sequence re-measured (resize, font load): re-place the companion on its new geometry
  useMotionValueEvent(seq.scene, "change", () => {
    syncSectionPosition(false);
  });
  // reduced motion: the sequence snaps K0 ↔ K5 at K1; crossfade like the hero's snap
  const seqSnapRef = useRef(false);
  useMotionValueEvent(seq.pp, "change", (v) => {
    if (!reducedRef.current) return;
    const snappedSeq = v >= SEQ_K.k1;
    if (snappedSeq === seqSnapRef.current) return;
    seqSnapRef.current = snappedSeq;
    animate(fade, [0, 1], { duration: REDUCED_CROSSFADE_MS / 1000, ease: "easeOut" });
  });

  // Once the dock reaches the bottom (p >= PHASE.dock[1]), finish reaching the corner within relocateDurationSec.
  useEffect(() => {
    if (scrollYProgress.get() >= PHASE.dock[1]) {
      dockedRef.current = true;
      setDocked(true);
      relTimed.set(1);
    }
  }, [scrollYProgress, relTimed]);

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    setDocked(v >= PHASE.dock[1]);
    if (reducedRef.current) {
      setSnapped(v >= PHASE.dock[1]);
      return;
    }
    const isDocked = v >= PHASE.dock[1];
    if (isDocked && !dockedRef.current) {
      dockedRef.current = true;
      relAnimRef.current?.stop();
      const g = geom.get();
      if (g) {
        const travel = Math.max(0, g.vh - g.dockTop - g.dockH - g.dockBottom);
        const shrinkEnd = onScreen(g, SPIRIT_REST).y + (SPIRIT_REST.height * g.s) / 2 + g.dockH / 2;
        const moveStart = moveStartFor(g, shrinkEnd, travel);
        const currentScrollRel = progress(v, [moveStart, PHASE.relocateEnd]);
        relTimed.set(Math.max(relTimed.get(), currentScrollRel));
      }
      relAnimRef.current = animate(relTimed, 1, { duration: PHASE.relocateDurationSec, ease: "linear" });
    } else if (!isDocked && dockedRef.current) {
      dockedRef.current = false;
      relAnimRef.current?.stop();
      relAnimRef.current = animate(relTimed, 0, { duration: 0.3, ease: "easeOut" });
    }
  });
  useEffect(() => {
    if (!reduced) {
      fade.set(1);
      return;
    }
    setSnapped(scrollYProgress.get() >= PHASE.dock[1]);
  }, [reduced, fade, scrollYProgress]);
  const firstSnap = useRef(true);
  useEffect(() => {
    if (firstSnap.current) {
      firstSnap.current = false;
      return;
    }
    if (!reduced) return;
    const anim = animate(fade, [0, 1], { duration: REDUCED_CROSSFADE_MS / 1000, ease: "easeOut" });
    return () => anim.stop();
  }, [snapped, reduced, fade]);

  const frame = useTransform((): Frame | null => {
    const g = geom.get();
    const p = scrollYProgress.get();
    if (!g) return null;
    return choreograph(reduced ? (snapped ? 1 : 0) : p, g, reduced ? 0 : relTimed.get());
  });

  const pick = <T,>(f: (fr: Frame) => T, fallback: T) => (fr: Frame | null) => (fr ? f(fr) : fallback);

  type CompanionFrame = {
    c: Point;
    w: number;
    h: number;
    m: number;
    pointer: { x: number; y: number; size: number; rotate: number; opacity: number };
  };

  const companionFrame = useTransform((): CompanionFrame | null => {
    const fr = frame.get();
    if (!fr) return null;
    const sp = seqPointer.get();
    if (sp && scrollYProgress.get() >= 1) {
      const c = { x: posX.get(), y: posY.get() };
      const m = mirrorM.get();
      lastRotateRef.current = sp.rotate;
      lastShownRef.current = { c, m };
      return {
        c,
        w: fr.guide.w,
        h: fr.guide.h,
        m,
        pointer: { x: c.x + sp.dx, y: c.y + sp.dy, size: sp.size, rotate: sp.rotate, opacity: fr.pointer.opacity },
      };
    }
    if (scrollYProgress.get() < 1 || reducedRef.current) {
      const g = geom.get();
      const { c, m } = g && !reducedRef.current ? handoffAt(g, fr) : { c: fr.c, m: fr.m };
      lastRotateRef.current = fr.pointer.rotate;
      lastShownRef.current = { c, m };
      return {
        c,
        w: fr.w,
        h: fr.h,
        m,
        pointer: { ...fr.pointer, x: fr.pointer.x + c.x - fr.c.x, y: fr.pointer.y + c.y - fr.c.y },
      };
    }
    const c = { x: posX.get(), y: posY.get() };
    const m = mirrorM.get();
    lastShownRef.current = { c, m };
    const ptr = pointerBoxAt(c, fr.guide.w, fr.guide.h, m);
    const ptrCenter = { x: ptr.x + ptr.size / 2, y: ptr.y + ptr.size / 2 };
    const mainAngle = angleTo(ptrCenter, mainTarget.get());
    const vx = posX.getVelocity();
    const vy = posY.getVelocity();
    const speed = Math.hypot(vx, vy);
    const pointerRotate = speed > 20
      ? lerpAngle(mainAngle, angleFromDir(vx, vy), clamp((speed - 20) / 120))
      : mainAngle;
    const nudgedPtr = nudgePointer(ptr, fr.guide.w, pointerRotate);
    lastRotateRef.current = pointerRotate;

    return {
      c,
      w: fr.guide.w,
      h: fr.guide.h,
      m,
      pointer: {
        x: nudgedPtr.x,
        y: nudgedPtr.y,
        size: nudgedPtr.size,
        rotate: pointerRotate,
        opacity: fr.pointer.opacity,
      },
    };
  });

  const out = {
    dockY: useTransform(frame, pick((f) => f.dockY, 0)),
    dockOpacity: fade,
    spiritScroll: {
      shift: {
        x: useTransform(frame, pick((f) => f.spirit.shiftX, 0)),
        y: useTransform(frame, pick((f) => f.spirit.shiftY, 0)),
      },
      boxScale: useTransform(frame, pick((f) => f.spirit.boxScale, 1)),
      parallaxWeight: useTransform(frame, pick((f) => f.spirit.weight, 1)),
      depthWeight: useTransform(frame, pick((f) => f.spirit.weight, 1)),
      // mid hand-off the overlay carries the spirit, so the in-stage one doesn't pop in mid-flight
      visibility: useTransform((): string => {
        const f = frame.get();
        return !f || (f.spirit.inStage && handoff.get() >= 1) ? "visible" : "hidden";
      }),
      opacity: fade,
    } satisfies SpiritScroll,
    overlay: {
      shift: {
        x: useTransform(companionFrame, (cf) => (cf ? cf.c.x - SPIRIT_REST.width / 2 : 0)),
        y: useTransform(companionFrame, (cf) => (cf ? cf.c.y - SPIRIT_REST.height / 2 : 0)),
      },
      boxScale: useTransform(companionFrame, (cf) => (cf ? cf.w / SPIRIT_REST.width : 1)),
      parallaxWeight: useMotionValue(0),
      depthWeight: useMotionValue(0),
      visibility: useTransform((): string => {
        const f = frame.get();
        return f && (!f.spirit.inStage || handoff.get() < 1) ? "visible" : "hidden";
      }),
      opacity: fade,
    } satisfies SpiritScroll,
    pointer: {
      x: useTransform(companionFrame, (cf) => (cf ? cf.pointer.x : 0)),
      y: useTransform(companionFrame, (cf) => (cf ? cf.pointer.y : 0)),
      size: useTransform(companionFrame, (cf) => (cf ? cf.pointer.size : 0)),
      rotate: useTransform(companionFrame, (cf) => (cf ? cf.pointer.rotate : POINTER.rotate)),
      opacity: useTransform(() => (companionFrame.get()?.pointer.opacity ?? 0) * fade.get()),
    } satisfies PointerBox,
    hintOpacity: useTransform(frame, pick((f) => f.hintOpacity, 1)),
  };
  // stable identity, so children can depend on these objects
  const stable = useRef(out);
  return { ...stable.current, introReady, docked };
}
