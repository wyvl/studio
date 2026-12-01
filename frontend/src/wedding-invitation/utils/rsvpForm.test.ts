import { describe, expect, it } from "vitest";
import {
  buildRsvpPayload, checkSlide, createGuest, formatGuestNames, getActivityDetails, getVisibleSlides,
  isNotInterested, nextSelectedActivities, toFormState, type RSVPFormPayload, type RSVPFormState,
} from "./rsvpForm";
import { NOT_INTERESTED_ACTIVITY } from "../data/rsvpActivities";

const form = (over: Partial<RSVPFormState> = {}): RSVPFormState => ({ ...toFormState(), ...over });

describe("toFormState", () => {
  it("starts empty with one guest and every question unanswered", () => {
    const f = toFormState();
    expect(f.attendanceStatus).toBeNull();
    expect(f.joinAfterWeddingActivities).toBeNull();
    expect(f.guests).toEqual([createGuest()]);
  });

  it("shows a saved flight time in AEST", () => {
    const saved = { flightArrival: "2026-09-05T02:30:00.000Z", guests: [] } as unknown as RSVPFormPayload;
    expect(toFormState(saved).flightArrival).toBe("2026-09-05T12:30");
  });

  it("drops activity answers when the guest is not joining after the wedding", () => {
    const saved = {
      attendanceStatus: true, joinAfterWeddingActivities: false, joinGroupDinner: true,
      selectedActivities: ["hotBalloon"], guests: [{ name: "Ann", type: "adult", dietaryRequirement: "" }],
    } as unknown as RSVPFormPayload;
    const f = toFormState(saved);
    expect(f.joinGroupDinner).toBeNull();
    expect(f.selectedActivities).toEqual([]);
  });
});

describe("getVisibleSlides", () => {
  it("skips straight to notes when not attending", () => {
    expect(getVisibleSlides(form({ attendanceStatus: false }))).toEqual(["attendance", "notes"]);
  });

  it("shows activities only when joining after the wedding", () => {
    expect(getVisibleSlides(form({ attendanceStatus: true }))).not.toContain("activities");
    expect(getVisibleSlides(form({ attendanceStatus: true, joinAfterWeddingActivities: true }))).toContain("activities");
  });
});

describe("checkSlide", () => {
  it("requires an attendance answer", () => {
    expect(checkSlide("attendance", form()).valid).toBe(false);
    expect(checkSlide("attendance", form({ attendanceStatus: true })).valid).toBe(true);
  });

  it.each([
    ["", false],
    ["not-an-email", false],
    ["a@b", false],
    ["  guest@example.com  ", true],
  ])("validates the email %j", (email, valid) => {
    expect(checkSlide("contact", form({ email })).valid).toBe(valid);
  });

  it("flags each guest without a name", () => {
    const res = checkSlide("guests", form({ guests: [{ ...createGuest(), name: "Ann" }, createGuest()] }));
    expect(res.valid).toBe(false);
    expect(res.guestNameErrors?.[0]).toBe("");
    expect(res.guestNameErrors?.[1]).not.toBe("");
  });

  it("asks for the group dinner before the activity list", () => {
    expect(checkSlide("activities", form()).scrollTo).toBe("groupDinner");
    expect(checkSlide("activities", form({ joinGroupDinner: false })).scrollTo).toBe("selectedActivities");
    expect(checkSlide("activities", form({ joinGroupDinner: false, selectedActivities: ["hotBalloon"] })).valid).toBe(true);
  });
});

describe("activities", () => {
  it("makes 'not interested' exclusive", () => {
    expect(nextSelectedActivities(["hotBalloon"], ["hotBalloon", NOT_INTERESTED_ACTIVITY])).toEqual([NOT_INTERESTED_ACTIVITY]);
    expect(nextSelectedActivities([NOT_INTERESTED_ACTIVITY], [NOT_INTERESTED_ACTIVITY, "hotBalloon"])).toEqual(["hotBalloon"]);
    expect(isNotInterested([NOT_INTERESTED_ACTIVITY])).toBe(true);
  });

  it("strips the price note from activity names", () => {
    const [balloon] = getActivityDetails(["hotBalloon"]);
    expect(balloon.name).toBe("Hot Balloon");
    expect(balloon.date).toBeTruthy();
  });
});

describe("formatGuestNames", () => {
  it.each([
    [[], null],
    [["Ann"], "Ann"],
    [["Ann", "Ben"], "Ann & Ben"],
    [["Ann", " ", "Ben", "Cy"], "Ann, Ben & Cy"],
  ])("formats %j", (names, expected) => {
    expect(formatGuestNames(names.map((name) => ({ ...createGuest(), name })))).toBe(expected);
  });
});

describe("buildRsvpPayload", () => {
  it("trims input and converts the flight time back to UTC", () => {
    const payload = buildRsvpPayload({
      ...form(),
      attendanceStatus: true,
      email: " guest@example.com ",
      flightArrival: "2026-09-05T12:30",
      joinAfterWeddingActivities: true,
      joinGroupDinner: true,
      selectedActivities: ["hotBalloon"],
      guests: [{ name: " Ann ", type: "adult", dietaryRequirement: " vegan " }],
    });
    expect(payload).toMatchObject({
      isSubmitted: true,
      email: "guest@example.com",
      flightArrival: "2026-09-05T02:30:00.000Z",
      joinGroupDinner: true,
      selectedActivities: ["hotBalloon"],
      guests: [{ name: "Ann", type: "adult", dietaryRequirement: "vegan" }],
    });
  });

  it("sends no guests or activities when not attending", () => {
    const payload = buildRsvpPayload({
      ...form(), attendanceStatus: false, joinAfterWeddingActivities: true, selectedActivities: ["hotBalloon"],
    });
    expect(payload.guests).toEqual([]);
    expect(payload.joinAfterWeddingActivities).toBe(false);
    expect(payload.selectedActivities).toEqual([]);
  });

  it("round-trips through the form state", () => {
    const payload = buildRsvpPayload({
      ...form(), attendanceStatus: true, email: "g@example.com", flightArrival: "2026-09-04T23:05",
      joinAfterWeddingActivities: false, guests: [{ name: "Ann", type: "child", dietaryRequirement: "" }],
    });
    expect(buildRsvpPayload({ ...toFormState(payload), attendanceStatus: true })).toEqual(payload);
  });
});
