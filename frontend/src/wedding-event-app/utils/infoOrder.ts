export type InfoKey = "timeline" | "ceremony" | "vow" | "iceCream" | "reception" | "demo" | "demo1";
export type TimedEventKey = "ceremony" | "vow" | "iceCream" | "reception";

export interface TimedEvent {
  key: TimedEventKey;
  label: string;
  background: string;
  time: string;
}

export const TIMED_EVENTS: TimedEvent[] = [
  { key: "ceremony", label: "Ceremony", background: "/wedding-event-app/info-2.png", time: "2026-09-06T00:00:00.000Z" },
  { key: "vow", label: "Vow", background: "/wedding-event-app/info-3.png", time: "2026-09-06T00:10:00.000Z" },
  { key: "iceCream", label: "Ice cream", background: "/wedding-event-app/info-4.png", time: "2026-09-06T01:00:00.000Z" },
  { key: "reception", label: "Reception", background: "/wedding-event-app/info-5.png", time: "2026-09-06T02:00:00.000Z" },
];

// Upcoming events bubble to the front (earliest-first); once an event has started/passed
// it sinks after whatever's still upcoming (also earliest-first within each group).
export const orderTimedEvents = (now: Date = new Date()): TimedEvent[] => {
  return [...TIMED_EVENTS].sort((a, b) => {
    const aPast = new Date(a.time).getTime() < now.getTime();
    const bPast = new Date(b.time).getTime() < now.getTime();
    if (aPast !== bPast) return aPast ? 1 : -1;
    return new Date(a.time).getTime() - new Date(b.time).getTime();
  });
};

export interface OrderedInfo {
  key: InfoKey;
  label: string;
  background: string | null;
  time: string | null;
}

// Builds the full, ordered list of circles shown in the row:
// [timeline, demo?, demo1?, ...timed events, read-demo?, read-demo1?]
// Demo/Demo1 sort with the unread stories up front; once read, they sink to the
// very end (lowest priority), same as Instagram bumping seen stories to the back.
export const buildInfoOrder = (params: {
  hasDemoStories: boolean;
  hasDemo1Stories: boolean;
  isDemoRead: boolean;
  isDemo1Read: boolean;
  now?: Date;
}): OrderedInfo[] => {
  const { hasDemoStories, hasDemo1Stories, isDemoRead, isDemo1Read, now } = params;

  const items: OrderedInfo[] = [];
  const trailing: OrderedInfo[] = [];

  items.push({ key: "timeline", label: "Timeline", background: "/wedding-event-app/info-1.png", time: null });

  if (hasDemoStories) {
    const demoItem: OrderedInfo = { key: "demo", label: "Demo", background: "/wedding-event-app/user-pics/demo.png", time: null };
    (isDemoRead ? trailing : items).push(demoItem);
  }
  if (hasDemo1Stories) {
    const demo1Item: OrderedInfo = { key: "demo1", label: "Demo1", background: "/wedding-event-app/user-pics/demo1.png", time: null };
    (isDemo1Read ? trailing : items).push(demo1Item);
  }

  for (const event of orderTimedEvents(now)) {
    items.push(event);
  }

  return [...items, ...trailing];
};
