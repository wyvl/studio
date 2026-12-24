import { describe, expect, it } from "vitest";
import { maxTravel } from "./spiritGaze";

describe("maxTravel", () => {
  it("lets the eyes move in every direction", () => {
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) expect(maxTravel(Math.cos(a), Math.sin(a))).toBeGreaterThan(10);
  });
});
