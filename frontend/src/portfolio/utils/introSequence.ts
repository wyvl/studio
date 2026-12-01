// The intro → portfolio sequence (usePortfolioSequence, docs/designs/2026-11-27-intro-to-portfolio-scroll-transition.md):
// the scene fit, then the headline, the "PORTFOLIO" word, the folder assembly and the companion for each value of pp.
// Pure functions of their inputs, like choreographyMath.
import { COMPANION, DIVIDER, HEADLINE_SHIFT, PHONE_COMPANION, SEQ_COMPANION, SEQ_FIT, SEQ_K, SPIRIT_SHRUNK, WORD } from "../data/scroll";
import { FOLDER_ASSEMBLY, FOLDER_SPACING, FOLDER_WIDTH_VW } from "../data/folder";
import {
  angleTo, arc, bandBox, centre, clamp, clampToRestBand, easeInOut, easeOut, guideBox, lerp, lerpAngle, lerpPt,
  nudgePointer, pointerBoxAt, progress, type Box, type Geom, type Point,
} from "./choreographyMath";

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
