// After K5 of the intro sequence: the folder opens and spills its cards into "I believe"
// (docs/designs/2026-11-29-portfolio-folder-spill-belief-links-satellites.md).
// Pure functions of their inputs, like choreographyMath.
import { BELIEF_SLOTS, CLOUD, FOLDER, FOLDER_CARDS, FOLDER_OPEN, SPILL, type FolderCard, type FolderCardId } from "../data/folder";
import { WEB_FRAME } from "../data/frames";
import { clamp, easeInOut, lerp, lerpPt, progress, type Point } from "./choreographyMath";
import type { SceneGeom } from "./introSequence";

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
