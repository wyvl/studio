import { describe, expect, it } from "vitest";
import { autoScrollTarget, isExternalScroll, keyIntent, runwayShare, wheelIntent } from "./heroAutoScroll";
import { AUTO_SCROLL, TYPING } from "../data/scroll";

const key = (k: string, extra: Partial<Parameters<typeof keyIntent>[0]> = {}) =>
  keyIntent({ key: k, shiftKey: false, altKey: false, ctrlKey: false, metaKey: false, target: null, ...extra });
// a stand-in element: matches a selector when `tags` lists it
const el = (...tags: string[]) => ({ closest: (selector: string) => (tags.some((t) => selector.includes(t)) ? {} : null) }) as unknown as EventTarget;

describe("autoScrollTarget", () => {
  it("lands the headline landBiasPx past the trigger line", () => {
    expect(autoScrollTarget(1700, 900, 10_000)).toBe(1700 - TYPING.triggerLine * 900 + AUTO_SCROLL.landBiasPx);
  });
  it("never passes the page's maximum scroll", () => {
    expect(autoScrollTarget(1700, 900, 1000)).toBe(1000);
  });
});

describe("runwayShare", () => {
  it("is proportional to distance when that is above the floor", () => {
    expect(runwayShare(0, 900, 1000)).toBeCloseTo(0.9);
  });
  it("never drops below runwayShareMin", () => {
    expect(runwayShare(0, 400, 1000)).toBe(AUTO_SCROLL.runwayShareMin);
  });
  it("stays inside (0, 1) at the extremes", () => {
    expect(runwayShare(0, 1000, 1000)).toBeLessThan(1);
    expect(runwayShare(0, 0, 0)).toBe(1);
  });
});

describe("wheelIntent", () => {
  it("reads vertical direction", () => {
    expect(wheelIntent({ deltaX: 0, deltaY: 40, ctrlKey: false })).toBe("down");
    expect(wheelIntent({ deltaX: 0, deltaY: -40, ctrlKey: false })).toBe("up");
  });
  it("ignores pinch-zoom, horizontal and empty wheels", () => {
    expect(wheelIntent({ deltaX: 0, deltaY: 40, ctrlKey: true })).toBeNull();
    expect(wheelIntent({ deltaX: 50, deltaY: 10, ctrlKey: false })).toBeNull();
    expect(wheelIntent({ deltaX: 0, deltaY: 0, ctrlKey: false })).toBeNull();
  });
});

describe("keyIntent", () => {
  it("maps the scroll keys", () => {
    expect(key(" ")).toBe("down");
    expect(key("PageDown")).toBe("down");
    expect(key("ArrowDown")).toBe("down");
    expect(key(" ", { shiftKey: true })).toBe("up");
    expect(key("ArrowUp")).toBe("up");
    expect(key("PageUp")).toBe("up");
    expect(key("Home")).toBe("up");
  });
  it("leaves End, other keys and modified keys alone", () => {
    expect(key("End")).toBeNull();
    expect(key("Enter")).toBeNull();
    expect(key("ArrowDown", { metaKey: true })).toBeNull();
    expect(key(" ", { altKey: true })).toBeNull();
  });
  it("ignores editable targets, and Space on a control", () => {
    expect(key("ArrowDown", { target: el("input") })).toBeNull();
    expect(key(" ", { target: el("button") })).toBeNull();
    expect(key("ArrowDown", { target: el("button") })).toBe("down");
  });
});

describe("isExternalScroll", () => {
  it("tolerates sub-pixel rounding", () => {
    expect(isExternalScroll(100.5, 100)).toBe(false);
    expect(isExternalScroll(100 + AUTO_SCROLL.externalTolPx + 1, 100)).toBe(true);
  });
});
