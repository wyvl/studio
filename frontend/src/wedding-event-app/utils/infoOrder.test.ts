import { describe, expect, it } from "vitest";
import { buildInfoOrder, orderTimedEvents, TIMED_EVENTS } from "./infoOrder";

const keys = (items: { key: string }[]) => items.map((i) => i.key);

describe("orderTimedEvents", () => {
  it("keeps chronological order before the day starts", () => {
    expect(keys(orderTimedEvents(new Date("2026-01-01T00:00:00Z")))).toEqual(keys(TIMED_EVENTS));
  });

  it("sinks events that have started behind the upcoming ones", () => {
    const now = new Date("2026-09-06T00:30:00Z"); // after the ceremony and vow, before ice cream
    expect(keys(orderTimedEvents(now))).toEqual(["iceCream", "reception", "ceremony", "vow"]);
  });
});

describe("buildInfoOrder", () => {
  const before = new Date("2026-01-01T00:00:00Z");

  it("always leads with the timeline", () => {
    const items = buildInfoOrder({ hasDemoStories: false, hasDemo1Stories: false, isDemoRead: false, isDemo1Read: false, now: before });
    expect(keys(items)).toEqual(["timeline", ...keys(TIMED_EVENTS)]);
  });

  it("puts unread stories up front and read ones last", () => {
    const items = buildInfoOrder({ hasDemoStories: true, hasDemo1Stories: true, isDemoRead: true, isDemo1Read: false, now: before });
    expect(keys(items)).toEqual(["timeline", "demo1", ...keys(TIMED_EVENTS), "demo"]);
  });
});
