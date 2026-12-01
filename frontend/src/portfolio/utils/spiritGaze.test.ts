import { describe, expect, it } from "vitest";
import { REACTION_ORDER, REACTIONS, type ReactionId } from "../data/hero";
import { eyesFit, gazeOffset, maxTravel } from "./spiritGaze";

describe("maxTravel", () => {
  it("lets the eyes move in every direction", () => {
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) expect(maxTravel(Math.cos(a), Math.sin(a))).toBeGreaterThan(10);
  });
});

describe("reactions", () => {
  for (const id of Object.keys(REACTIONS) as ReactionId[]) {
    it(`${id}: every frame keeps the eyes inside the orb`, () => {
      for (const f of REACTIONS[id].frames) {
        const g = gazeOffset(f.gaze?.[0] ?? 0, f.gaze?.[1] ?? 0);
        expect(eyesFit(f.l ?? { sx: 1, sy: 1 }, f.r ?? { sx: 1, sy: 1 }, g), `at ${f.at}`).toBe(true);
      }
    });

    it(`${id}: starts and ends neutral, frames in order`, () => {
      const { frames } = REACTIONS[id];
      expect(frames[0]).toEqual({ at: 0 });
      // neutral at the end, give or take whole turns (spin)
      const { body, ...last } = frames[frames.length - 1];
      expect(last).toEqual({ at: 1 });
      const { rotate = 0, ...rest } = body ?? {};
      expect(rest).toEqual({});
      expect(rotate % 360).toBe(0);
      for (let i = 1; i < frames.length; i++) expect(frames[i].at).toBeGreaterThan(frames[i - 1].at);
    });
  }
});

describe("REACTION_ORDER", () => {
  it("plays every reaction once per cycle", () => {
    expect([...REACTION_ORDER].sort()).toEqual(Object.keys(REACTIONS).sort());
  });
});
