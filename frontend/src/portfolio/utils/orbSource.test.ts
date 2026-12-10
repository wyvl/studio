import { describe, expect, it } from "vitest";
import { ORB_FULL, ORB_SM } from "../data/hero";
import { orbSource } from "./orbSource";

describe("orbSource", () => {
  it("picks the file the srcset would", () => {
    expect(orbSource(375, 3)).toBe(ORB_FULL.src);   // 200 × 3 = 600 > 400
    expect(orbSource(375, 2)).toBe(ORB_SM.src);     // 200 × 2 = 400
    expect(orbSource(760, 2)).toBe(ORB_SM.src);
    expect(orbSource(1023, 2)).toBe(ORB_SM.src);
    expect(orbSource(1024, 1)).toBe(ORB_FULL.src);  // 551 > 400
    expect(orbSource(1440, 1)).toBe(ORB_FULL.src);
  });
});
