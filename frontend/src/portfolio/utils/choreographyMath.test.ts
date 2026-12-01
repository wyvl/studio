import { describe, expect, it } from "vitest";
import {
  angleTo, clamp, clampToRestBand, dirFromAngle, easeInOut, guideBox, lerpAngle, progress, restBand, type Geom,
} from "./choreographyMath";
import { assemblyAt, companionAt, fitScene, headlineAt, wordAt } from "./introSequence";
import { beliefSlots, cardSpillAt, cardT, folderOpenAt, spillProgress, type SpillGeom } from "./folderSpill";
import { FOLDER_CARDS } from "../data/folder";

// Round every number so the snapshots survive last-bit float differences between machines.
const round = (v: unknown): unknown => {
  if (typeof v === "number") return Math.round(v * 1e4) / 1e4;
  if (Array.isArray(v)) return v.map(round);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, round(x)]));
  return v;
};

const PP = [0, 0.1, 0.2, 0.3, 0.45, 0.5, 0.6, 0.7, 0.8, 0.9, 1];

const desktop: Geom = {
  vw: 1440, vh: 900, stage: { left: 160, top: 0 }, s: 1, dockTop: 820, dockH: 64, dockBottom: 16,
  safe: { top: 0, right: 0, left: 0 }, phone: false,
};
const phone: Geom = {
  vw: 390, vh: 844, stage: { left: 0, top: 0 }, s: 0.32, dockTop: 770, dockH: 56, dockBottom: 18,
  safe: { top: 47, right: 0, left: 0 }, phone: true,
};

const scene = (g: Geom) =>
  fitScene({
    vw: g.vw, vh: g.vh, seqTop: 0, s: g.s, phone: g.phone, desk: !g.phone && g.vw >= 1024,
    headlineTop: 120, headlineLeft: 180,
    desc: { left: g.phone ? 24 : 520, right: g.phone ? 366 : 1200, top: 200, bottom: 360, lineH: 28 },
    W: 900,
  });

describe("primitives", () => {
  it("clamp and progress stay within 0..1", () => {
    expect(clamp(-1)).toBe(0);
    expect(clamp(2)).toBe(1);
    expect(clamp(5, 0, 10)).toBe(5);
    expect(progress(0.5, [0, 1])).toBe(0.5);
    expect(progress(-3, [0, 1])).toBe(0);
    expect(progress(3, [0, 1])).toBe(1);
  });

  it("easeInOut is symmetric and pinned at its ends", () => {
    expect(easeInOut(0)).toBe(0);
    expect(easeInOut(1)).toBe(1);
    expect(easeInOut(0.5)).toBeCloseTo(0.5);
    expect(easeInOut(0.25) + easeInOut(0.75)).toBeCloseTo(1);
  });

  it("lerpAngle takes the short way round", () => {
    expect(lerpAngle(350, 10, 0.5)).toBeCloseTo(360);
    expect(lerpAngle(10, 350, 0.5)).toBeCloseTo(0);
  });

  it("dirFromAngle inverts angleTo", () => {
    const from = { x: 10, y: 10 };
    const to = { x: 70, y: -30 };
    const d = dirFromAngle(angleTo(from, to));
    const len = Math.hypot(to.x - from.x, to.y - from.y);
    expect(d.x).toBeCloseTo((to.x - from.x) / len);
    expect(d.y).toBeCloseTo((to.y - from.y) / len);
  });
});

describe("companion resting band", () => {
  it("keeps a resting box inside the viewport band on desktop", () => {
    const box = { w: 100, h: 80 };
    const b = restBand(desktop, box);
    const c = clampToRestBand({ x: -500, y: 5000 }, box, desktop);
    expect(c.x - box.w / 2).toBeGreaterThanOrEqual(b.minX);
    expect(c.y - box.h / 2).toBeLessThanOrEqual(b.maxY);
  });

  it("leaves the centre alone on phones", () => {
    const c = { x: -500, y: 5000 };
    expect(clampToRestBand(c, { w: 100, h: 80 }, phone)).toEqual(c);
  });

  it("guideBox sits above the dock", () => {
    for (const g of [desktop, phone]) {
      const b = guideBox(g);
      expect(b.y + b.h).toBeLessThanOrEqual(g.vh - g.dockBottom - g.dockH);
    }
  });
});

// Characterisation: these snapshots pin the scroll choreography's current output, so refactors can't move it.
describe.each([
  ["desktop", desktop],
  ["phone", phone],
])("intro → portfolio sequence (%s)", (_, g) => {
  const sg = scene(g);

  it("fits the scene", () => {
    expect(round(sg)).toMatchSnapshot();
  });

  it("animates the headline, word, folder and companion", () => {
    const frames = PP.map((pp) => ({
      pp,
      headline: headlineAt(pp, sg),
      word: wordAt(pp, sg),
      assembly: assemblyAt(pp, sg),
      companion: companionAt(pp, sg, g),
    }));
    expect(round(frames)).toMatchSnapshot();
  });
});

describe("folder spill", () => {
  const sg = scene(desktop);
  const slots = beliefSlots({
    section: { width: 1280, height: 900 },
    copy: { left: 300, top: 360, right: 720, bottom: 500 },
    desk: true,
  });
  const g: SpillGeom = {
    yOpen: 2000, y0: 2200, y1: 3200, sceneTop: 1500, sceneLeft: 0, section: { left: 80, top: 3000 },
  };

  it("places every folder card", () => {
    expect(Object.keys(slots).sort()).toEqual(FOLDER_CARDS.map((c) => c.id).sort());
    expect(round(slots)).toMatchSnapshot();
  });

  it("opens the flap from shut to open", () => {
    expect(round([0, 0.25, 0.5, 0.75, 1].map(folderOpenAt))).toMatchSnapshot();
  });

  it("maps scroll to spill progress", () => {
    expect(spillProgress(0, g)).toBe(0);
    expect(spillProgress(2700, g)).toBeCloseTo(0.5);
    expect(spillProgress(9999, g)).toBe(1);
    expect(cardT(0, 0)).toBe(0);
    expect(cardT(1, FOLDER_CARDS.length - 1)).toBe(1);
  });

  it("starts each card at rest and lands it in its slot", () => {
    for (const c of FOLDER_CARDS) {
      const start = cardSpillAt(0, c, slots[c.id], sg, g);
      expect(start.x).toBeCloseTo(0);
      expect(start.y).toBeCloseTo(0);
      expect(start.rotate).toBeCloseTo(c.rotate);
      expect(cardSpillAt(1, c, slots[c.id], sg, g).rotate).toBeCloseTo(slots[c.id].rotate);
    }
    const path = FOLDER_CARDS.map((c) => [0.1, 0.3, 0.5, 0.7, 0.9].map((t) => cardSpillAt(t, c, slots[c.id], sg, g)));
    expect(round(path)).toMatchSnapshot();
  });
});
