// Pure geometry shared by the scroll choreographies on /new: the hero + companion (useScrollChoreography) and the
// intro → portfolio sequence (usePortfolioSequence, docs/designs/2026-11-27-intro-to-portfolio-scroll-transition.md).
// No React, no DOM: every function is a pure function of its inputs, so scrolling back retraces the same path.
import {
  COMPANION, DIVIDER, POINTER, RELOCATE_ARC, REST_BAND, SEQ_COMPANION, SEQ_FIT, SEQ_K, PHONE_COMPANION, SPIRIT_SHRUNK, WORD,
  HEADLINE_SHIFT,
} from "../data/scroll";
import {
  BELIEF_SLOTS, CLOUD, FOLDER, FOLDER_ASSEMBLY, FOLDER_CARDS, FOLDER_OPEN, FOLDER_SPACING, FOLDER_WIDTH_VW, SPILL, type FolderCard, type FolderCardId,
} from "../data/folder";
import { WEB_FRAME } from "../data/frames";

// Measured layout, in screen px relative to the pinned box (at the viewport top while pinned).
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
const lerpPt = (a: Point, b: Point, t: number): Point => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });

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
const bandBox = (b: Box, g: Geom): Box => {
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

// ---------- Intro → portfolio sequence ----------

// Measured scene layout (usePortfolioSequence). x/y are scene px (the sticky scene's top-left), except
// headlinePinnedTop, which is viewport px once pinned (= seqTop + headline offset in the scene).
export type SceneGeom = {
  vw: number;
  vh: number;
  seqTop: number;
  sceneH: number;
  s: number;
  phone: boolean;
  desk: boolean;
  headlineTop: number;        // scene px
  headlinePinnedTop: number;  // viewport px
  shift: number;              // headline shift, px
  desc: { left: number; right: number; bottom: number };
  line: { L: number; y: number; visible: boolean };
  k: number;
  ka: number;                 // the folder assembly's own scale: its K5 width (folder + cards) is FOLDER_WIDTH_VW of the viewport
  after: number;              // px of page kept below the runway so the assembly's lowest card clears the next section
  C: Point;                   // scene px
  W: number;                  // the word's unscaled width at --seq-word-size
};

// Scene fit (doc "Units and symbols"): k, the word centre C, and the line.
export function fitScene(m: {
  vw: number; vh: number; seqTop: number; s: number; phone: boolean; desk: boolean;
  headlineTop: number; headlineLeft: number; desc: { left: number; right: number; top: number; bottom: number; lineH: number };
  W: number;
}): SceneGeom {
  const headlinePinnedTop = m.seqTop + m.headlineTop;
  const k = Math.max(0.01, Math.min(m.vw / SEQ_FIT.frameWidth, (m.vh - headlinePinnedTop) / SEQ_FIT.span));
  const box = FOLDER_ASSEMBLY.box;
  const ka = Math.max(0.01, ((m.desk ? FOLDER_WIDTH_VW.desk : FOLDER_WIDTH_VW.narrow) * m.vw) / box.w);
  const C = {
    x: m.vw / 2,
    // the gap under the description is exactly FOLDER_SPACING.top (box.dy is the highest card's top, from C)
    y: m.desc.bottom + (m.desk ? FOLDER_SPACING.top.desk : FOLDER_SPACING.top.narrow) - box.dy * ka,
  };
  const sceneH = m.vh - m.seqTop;
  const after = Math.max(0, Math.ceil(C.y + (box.dy + box.h) * ka + FOLDER_SPACING.bottom - sceneH));
  const L = m.desc.left - DIVIDER.gap * m.s;
  const shift = m.phone ? 0 : m.desk ? HEADLINE_SHIFT * m.s : Math.max(0, Math.min(HEADLINE_SHIFT * m.s, m.headlineLeft - 16));
  return {
    vw: m.vw,
    vh: m.vh,
    seqTop: m.seqTop,
    sceneH,
    s: m.s,
    phone: m.phone,
    desk: m.desk,
    headlineTop: m.headlineTop,
    headlinePinnedTop,
    shift,
    desc: { left: m.desc.left, right: m.desc.right, bottom: m.desc.bottom },
    line: { L, y: m.desc.top + m.desc.lineH / 2, visible: !m.phone && L >= DIVIDER.minLength },
    k,
    ka,
    after,
    C,
    W: Math.max(1, m.W),
  };
}

export function headlineAt(pp: number, sg: SceneGeom) {
  const t = sg.phone ? 0 : easeInOut(progress(pp, [0, SEQ_K.k1]));
  return { x: -sg.shift * t, lineScale: t, dotX: sg.line.L * t };
}

export type WordFrame = {
  x: number; y: number; scale: number; rotate: number; skewX: number; scaleY: number;
  opacity: number; soft: number; sharp: number;
};

export function wordAt(pp: number, sg: SceneGeom): WordFrame {
  const { k, C, vw, W } = sg;
  const scale3 = (WORD.k3Width * k) / W;
  const scale5 = (WORD.endWidthVw * vw) / W;
  const o5 = { x: C.x - (WORD.endWidthVw * vw) / 2, y: C.y };
  const flat = { rotate: 0, skewX: 0, scaleY: 1 };

  const { k1, k2, k3, k4 } = SEQ_K;
  const tilt = WORD.tilt;
  const o1 = { x: C.x + WORD.origin.k1.dx * k, y: C.y + WORD.origin.k1.dy * k };
  const o2 = { x: C.x + WORD.origin.k2.dx * k, y: C.y + WORD.origin.k2.dy * k };
  const o3 = { x: C.x - (WORD.k3Width * k) / 2, y: C.y };
  // K0: on the K1 → K2 line of travel, its left end at the viewport's right edge
  const dir = { x: o1.x - o2.x, y: o1.y - o2.y };
  const o0 = { x: vw, y: o1.y + ((vw - o1.x) * dir.y) / (dir.x || 1) };

  if (pp <= k2) {
    const o = pp <= k1 ? lerpPt(o0, o1, progress(pp, [0, k1])) : lerpPt(o1, o2, progress(pp, [k1, k2]));
    const opacity = easeInOut(progress(pp, [0, WORD.fadeIn * k1]));
    return { ...o, scale: scale3, ...tilt, opacity, soft: 1, sharp: 0 };
  }
  if (pp <= k3) {
    const t = progress(pp, [k2, k3]);
    const e = easeOut(t);
    return {
      ...lerpPt(o2, o3, e),
      scale: scale3,
      rotate: lerp(tilt.rotate, 0, e),
      skewX: lerp(tilt.skewX, 0, e),
      scaleY: lerp(tilt.scaleY, 1, e),
      opacity: 1,
      sharp: 0,
      soft: 1,
    };
  }
  const e = easeInOut(progress(pp, [k3, k4]));
  return { ...lerpPt(o3, o5, e), scale: lerp(scale3, scale5, e), ...flat, opacity: 1, soft: 1, sharp: 0 };
}

// The assembly's translateY (scene px) on top of its K5 position.
export function assemblyAt(pp: number, sg: SceneGeom): number {
  const { ka, C, sceneH } = sg;
  const offscreen = Math.max(0, sceneH - (C.y + FOLDER_ASSEMBLY.box.dy * ka) + FOLDER_ASSEMBLY.offscreenMargin * ka);
  const k4 = Math.min(FOLDER_ASSEMBLY.k4Rise * ka, offscreen);
  if (pp <= SEQ_K.k3) return offscreen;
  if (pp <= SEQ_K.k4) return lerp(offscreen, k4, easeInOut(progress(pp, [SEQ_K.k3, SEQ_K.k4])));
  return lerp(k4, 0, easeInOut(progress(pp, [SEQ_K.k4, 1])));
}

export type CompanionTarget = {
  c: Point; w: number; h: number; m: number;
  pointer: { x: number; y: number; size: number; rotate: number };
};

// The introduction's content box (headline → description), viewport px while pinned.
export function introContent(sg: SceneGeom): Box {
  const top = sg.headlinePinnedTop;
  return { x: sg.desc.left, y: top, w: sg.desc.right - sg.desc.left, h: sg.desc.bottom + sg.seqTop - top };
}

// R: the intro rest spot: on the left of "Hello"; on phones 45° below-right of the introduction (PHONE_COMPANION).
export function restSpot(sg: SceneGeom, g: Geom): { box: Box; m: number } {
  const guide = guideBox(g);
  if (sg.phone) {
    const content = introContent(sg);
    const cc = centre(content);
    const cx = guide.x + guide.w / 2;
    const minY = content.y + content.h + PHONE_COMPANION.gap;
    const maxY = g.vh - g.dockBottom - g.dockH - COMPANION.gutter - guide.h;
    const y = clamp(cc.y + (cx - cc.x) - guide.h / 2, minY, Math.max(minY, maxY));
    return { box: { ...guide, y }, m: 1 };
  }
  const x = sg.desk ? guide.x : COMPANION.gutter + g.safe.left;
  const y = Math.max(sg.headlinePinnedTop + SEQ_COMPANION.restDy * sg.s, COMPANION.gutter + g.safe.top);
  return { box: bandBox({ ...guide, x, y }, g), m: 0 };
}

export function arc(g: Geom, guide: Box, a: Point, b: Point, t: number): Point {
  const ctl = control(g, a, b, guide);
  const mt = 1 - t;
  return { x: mt * mt * a.x + 2 * mt * t * ctl.x + t * t * b.x, y: mt * mt * a.y + 2 * mt * t * ctl.y + t * t * b.y };
}

// Where the companion is (viewport px) for one value of pp while the sequence owns it.
export function companionAt(pp: number, sg: SceneGeom, g: Geom): CompanionTarget {
  const guide = guideBox(g);
  const { w, h } = guide;
  const finish = (c: Point, m: number, k5 = 0, aim?: Point): CompanionTarget => {
    const base = pointerBoxAt(c, w, h, m);
    const kk = w / SPIRIT_SHRUNK.width;
    const p5 = SEQ_COMPANION.pointerK5;
    // K5: the arrow's bbox (p5.box) is centred at the same point as the 49.2-wide box the Companion layer expects
    const k5Box = {
      x: c.x - w / 2 + (p5.dx + p5.box / 2) * kk - base.size / 2,
      y: c.y - h / 2 + (p5.dy + p5.box / 2) * kk - base.size / 2,
      size: base.size,
    };
    const box = { x: lerp(base.x, k5Box.x, k5), y: lerp(base.y, k5Box.y, k5), size: base.size };
    const rotate = aim
      ? angleTo({ x: box.x + box.size / 2, y: box.y + box.size / 2 }, aim)
      : lerpAngle(SEQ_COMPANION.restRotate, p5.rotate, k5);
    return { c, w, h, m, pointer: { ...nudgePointer(box, w, rotate), rotate } };
  };

  const rest = restSpot(sg, g);
  const R = centre(rest.box);
  if (sg.phone) {
    // point at the introduction, then turn to "PORTFOLIO" / the folder (C) as the word comes into focus
    const t = easeInOut(progress(pp, [SEQ_K.k1, SEQ_K.k3]));
    const aim = lerpPt(centre(introContent(sg)), { x: sg.C.x, y: sg.C.y + sg.seqTop }, t);
    return finish(R, rest.m, 0, aim);
  }

  // scene → viewport (pinned scene top = seqTop)
  const v = (p: Point): Point => ({ x: p.x, y: p.y + sg.seqTop });
  const boxCentre = (topLeft: Point): Point => ({ x: topLeft.x + w / 2, y: topLeft.y + h / 2 });
  const { k, C } = sg;
  const band = (c: Point) => clampToRestBand(c, guide, g);
  const p1 = band(boxCentre(v({ x: C.x + SEQ_COMPANION.k1.dx * k, y: C.y + SEQ_COMPANION.k1.dy * k })));
  const p5 = band(boxCentre(v({ x: C.x + SEQ_COMPANION.k5.dx * k, y: C.y + SEQ_COMPANION.k5.dy * k })));
  const attached = (q: number): Point => {
    const wf = wordAt(q, sg);
    const tl = v({ x: wf.x + SEQ_COMPANION.attach.dx * k, y: wf.y + SEQ_COMPANION.attach.dy * k });
    return band(boxCentre({
      x: Math.max(tl.x, COMPANION.gutter + g.safe.left),
      y: Math.max(tl.y, COMPANION.gutter + g.safe.top),
    }));
  };
  const { k1, k2, k3, k4 } = SEQ_K;

  if (pp <= k1) {
    const t = easeInOut(progress(pp, [0, k1]));
    return finish(arc(g, guide, R, p1, t), lerp(rest.m, 0, t));
  }
  if (pp <= k2) return finish(attached(pp), 0);
  if (pp <= k3) {
    const t = easeInOut(progress(pp, [k2, k3]));
    return finish(arc(g, guide, attached(k2), R, t), lerp(0, rest.m, t));
  }
  if (pp <= k4) return finish(R, rest.m);
  const t = easeInOut(progress(pp, [k4, 1]));
  return finish(arc(g, guide, R, p5, t), lerp(rest.m, 0, t), t);
}

// ---------- After K5: the folder spills its cards into "I believe" ----------
// docs/designs/2026-11-29-portfolio-folder-spill-belief-links-satellites.md

// A folder card's unrotated box in assembly px (Figma px from C). A web card's box is its screenshot (height from the
// file's aspect, as the old height: auto); a phone's is the iPhone frame's.
export function cardBox(c: FolderCard) {
  const height = c.frame === "web-light" && c.width && c.height ? (c.w * c.height) / c.width : c.h;
  return { left: c.dx - c.w / 2, top: c.dy - c.h / 2, width: c.w, height };
}
export const cardCentre = (c: FolderCard): Point => {
  const b = cardBox(c);
  return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
};

// A landed card: centre (x, y) in #belief px, its box w × h (cardBox scaled), rotate in CSS deg.
export type BeliefSlot = { id: FolderCardId; x: number; y: number; w: number; h: number; rotate: number };
type Rect = { left: number; top: number; right: number; bottom: number };

// The card's outer outline (web chrome included) around its centre, at landed width w, as 4 corners.
function outline(c: FolderCard, w: number, h: number, rotate: number): Point[] {
  const wu = c.frame === "web-light" ? w / WEB_FRAME.screenW : 0;
  const l = -w / 2 - WEB_FRAME.inset * wu;
  const r = w / 2 + WEB_FRAME.inset * wu;
  const t = -h / 2 - WEB_FRAME.toolbar * wu;
  const b = h / 2 + WEB_FRAME.inset * wu;
  const rad = (rotate * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return [
    { x: l, y: t },
    { x: r, y: t },
    { x: r, y: b },
    { x: l, y: b },
  ].map((p) => ({ x: p.x * cos - p.y * sin, y: p.x * sin + p.y * cos }));
}

// Separating-axis test for two convex polygons.
function polygonsOverlap(a: Point[], b: Point[]): boolean {
  for (const poly of [a, b]) {
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i];
      const q = poly[(i + 1) % poly.length];
      const axis = { x: q.y - p.y, y: p.x - q.x };
      const proj = (pts: Point[]) => pts.map((v) => v.x * axis.x + v.y * axis.y);
      const pa = proj(a);
      const pb = proj(b);
      if (Math.max(...pa) < Math.min(...pb) || Math.max(...pb) < Math.min(...pa)) return false;
    }
  }
  return true;
}

// Where each card lands around the belief copy (section px). Desk: around the left-placed copy, scaled by the free
// space on its right; narrow: above and below the copy.
export function beliefSlots(m: { section: { width: number; height: number }; copy: Rect; desk: boolean }): Record<FolderCardId, BeliefSlot> {
  const { section, copy, desk } = m;
  const out = {} as Record<FolderCardId, BeliefSlot>;
  const u = clamp((section.width - copy.right) / 490, 0.7, 1);
  const cy = (copy.top + copy.bottom) / 2;
  for (const c of FOLDER_CARDS) {
    const b = cardBox(c);
    let x: number;
    let y: number;
    let rho: number;
    let rotate: number;
    if (desk) {
      const d = BELIEF_SLOTS.desk[c.id];
      rho = d.rho * u;
      x = (d.edge === "left" ? copy.left : copy.right) + d.dx * u;
      y = cy + d.dy * u;
      rotate = d.rotate;
    } else {
      const d = BELIEF_SLOTS.narrow[c.id];
      rho = d.rho;
      x = copy.left + d.fx * (copy.right - copy.left);
      y = (d.from === "top" ? copy.top : copy.bottom) + d.dy;
      rotate = d.rotate;
    }
    const w = b.width * rho;
    const h = b.height * rho;
    // keep the rotated outline inside the section (desk: plus the container's 16px gutter)
    const xs = outline(c, w, h, rotate).map((p) => p.x);
    const [lo, hi] = desk ? [-16, section.width + 16] : [4, section.width - 4];
    x = Math.max(lo - Math.min(...xs), Math.min(hi - Math.max(...xs), x));
    out[c.id] = { id: c.id, x, y, w, h, rotate };
  }
  if (import.meta.env.DEV) {
    const pad = 12;
    const copyPoly = [
      { x: copy.left - pad, y: copy.top - pad },
      { x: copy.right + pad, y: copy.top - pad },
      { x: copy.right + pad, y: copy.bottom + pad },
      { x: copy.left - pad, y: copy.bottom + pad },
    ];
    for (const c of FOLDER_CARDS) {
      const s = out[c.id];
      const poly = outline(c, s.w, s.h, s.rotate).map((p) => ({ x: p.x + s.x, y: p.y + s.y }));
      if (polygonsOverlap(poly, copyPoly)) console.warn(`[belief] card ${c.id} overlaps the belief copy`, s);
    }
  }
  return out;
}

// Measured document geometry for the spill (usePortfolioSequence).
export type SpillGeom = {
  yOpen: number;              // scrollY where the folder's centre reaches FOLDER_OPEN.centreAt of the viewport: the flap opens
  y0: number;                 // scrollY where the spill starts (FOLDER_OPEN.leadVh after yOpen)
  y1: number;                 // scrollY where every card has landed
  sceneTop: number;           // the unpinned scene's document top-left
  sceneLeft: number;
  section: { left: number; top: number };   // #belief's document top-left
};

// The cloud flap's pose at open progress o (0 shut → 1 open, FOLDER_OPEN.keys; linear between keys).
export function folderOpenAt(o: number) {
  const keys = FOLDER_OPEN.keys;
  let i = 0;
  while (i < keys.length - 2 && o > keys[i + 1].at) i++;
  const a = keys[i];
  const b = keys[i + 1];
  const t = (o - a.at) / (b.at - a.at);   // may run outside 0…1 on an overshooting ease: extrapolates the end segment
  return {
    dx: lerp(a.dx, b.dx, t),
    dy: lerp(a.dy, b.dy, t),
    skewX: lerp(a.skewX, b.skewX, t),
    rotateX: lerp(a.rotateX, b.rotateX, t),
  };
}

export const spillProgress = (scrollY: number, g: SpillGeom) => clamp((scrollY - g.y0) / Math.max(1, g.y1 - g.y0));

// Card i's own progress through the spill.
export const cardT = (sp: number, i: number) => progress(sp, [i * SPILL.stagger, i * SPILL.stagger + SPILL.dur]);

export type CardSpill = { x: number; y: number; scale: number; rotate: number };

// The folder's outline (blue back ∪ glass front), assembly px relative to C: a card never crosses it on its way out.
const FOLDER_EXTENT = {
  left: Math.min(FOLDER.dx - FOLDER.w / 2, CLOUD.dx - CLOUD.w / 2),
  right: Math.max(FOLDER.dx + FOLDER.w / 2, CLOUD.dx + CLOUD.w / 2),
  top: FOLDER.dy - FOLDER.h / 2,
  bottom: Math.max(FOLDER.dy + FOLDER.h / 2, CLOUD.dy + CLOUD.h / 2),
};

// The travelling copy's transform on top of its K5 box (assembly px). Owner, 2026-11-30: it never passes through the
// folder's bottom. It rises straight up out of the folder until it clears the top, glides left or right until it
// clears the folder's side, falls past the folder's bottom, then eases into its slot. Each leg eases in and out on
// its own, so the card settles at each turn. At t = 1 its on-screen box is exactly the slot's (centre, width,
// rotation), which is where the link takes over.
export function cardSpillAt(t: number, c: FolderCard, slot: BeliefSlot, sg: SceneGeom, g: SpillGeom): CardSpill {
  const from = cardCentre(c);
  const T = {
    x: (g.section.left + slot.x - g.sceneLeft - sg.C.x) / sg.ka,
    y: (g.section.top + slot.y - g.sceneTop - sg.C.y) / sg.ka,
  };
  // the card's rotated half-extents at rest (its largest: it only shrinks on the way)
  const b = cardBox(c);
  const rad = (c.rotate * Math.PI) / 180;
  const hw = (Math.abs(b.width * Math.cos(rad)) + Math.abs(b.height * Math.sin(rad))) / 2;
  const hh = (Math.abs(b.width * Math.sin(rad)) + Math.abs(b.height * Math.cos(rad))) / 2;
  const m = SPILL.clearance;
  // waypoints (card centre): up above the folder, out past its side (towards the slot), down below it, into the slot
  const apexY = Math.min(from.y - SPILL.lift, FOLDER_EXTENT.top - m - hh);
  const side = T.x >= from.x ? 1 : -1;
  const outX = side > 0 ? FOLDER_EXTENT.right + m + hw : FOLDER_EXTENT.left - m - hw;
  const laneX = side > 0 ? Math.max(T.x, outX) : Math.min(T.x, outX);
  const belowY = Math.max(T.y, FOLDER_EXTENT.bottom + m + hh);
  const pts: Point[] = [from, { x: from.x, y: apexY }, { x: laneX, y: apexY }, { x: laneX, y: belowY }, T];
  // time per leg: rise and glide get fixed shares, the fall and settle split the rest by length
  const fall = Math.abs(belowY - apexY);
  const settle = Math.hypot(T.x - laneX, T.y - belowY);
  const rest = 1 - SPILL.riseShare - SPILL.glideShare;
  const shares = [
    SPILL.riseShare,
    SPILL.glideShare,
    fall + settle > 0 ? (rest * fall) / (fall + settle) : rest,
    fall + settle > 0 ? (rest * settle) / (fall + settle) : 0,
  ];
  let at = from;
  let acc = 0;
  for (let i = 0; i < shares.length; i++) {
    const end = acc + shares[i];
    if (t <= end || i === shares.length - 1) {
      const k = shares[i] > 0 ? easeInOut(clamp((t - acc) / shares[i])) : 1;
      at = lerpPt(pts[i], pts[i + 1], k);
      break;
    }
    acc = end;
  }
  // it turns and shrinks to its landed size from the glide on
  const e = easeInOut(clamp((t - SPILL.riseShare) / (1 - SPILL.riseShare)));
  return {
    x: at.x - from.x,
    y: at.y - from.y,
    scale: lerp(1, slot.w / (c.w * sg.ka), e),
    rotate: lerp(c.rotate, slot.rotate, e),
  };
}
