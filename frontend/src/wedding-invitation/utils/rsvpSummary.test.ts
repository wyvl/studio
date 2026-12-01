import { describe, expect, it } from "vitest";
import { buildRsvpSummary } from "./rsvpSummary";
import { toFormState } from "./rsvpForm";
import { NOT_INTERESTED_ACTIVITY } from "../data/rsvpActivities";

describe("buildRsvpSummary", () => {
  it("summarises an unanswered form", () => {
    const s = buildRsvpSummary(toFormState());
    expect(s.attendanceText).toBe("Not attending");
    expect(s.guestsText).toBe("Not attending");
    expect(s.travelDetails).toEqual({ flightArrival: "Not provided", hotelAddress: "Not provided", needsShuttle: false });
    expect(s.afterWeddingDetails.joiningAfterWeddingActivities).toBe("Not answered");
    expect(s.afterWeddingDetails.groupDinner).toBe("Not answered");
  });

  it("summarises an attending group", () => {
    const s = buildRsvpSummary({
      ...toFormState(),
      attendanceStatus: true,
      joinAfterWeddingActivities: true,
      joinGroupDinner: false,
      selectedActivities: ["hotBalloon"],
      guests: [
        { name: "Ann", type: "adult", dietaryRequirement: "" },
        { name: "Ben", type: "child", dietaryRequirement: "" },
      ],
    });
    expect(s.attendanceText).toBe("Attending");
    expect(s.guestsText).toBe("Ann & Ben");
    expect(s.afterWeddingDetails).toMatchObject({ joiningAfterWeddingActivities: "Yes", groupDinner: "No", notInterested: false });
    expect(s.afterWeddingDetails.activities.map((a) => a.name)).toEqual(["Hot Balloon"]);
  });

  it("falls back when attending guests have no names yet", () => {
    expect(buildRsvpSummary({ ...toFormState(), attendanceStatus: true }).guestsText).toBe("No guests listed");
  });

  it("flags 'not interested'", () => {
    const s = buildRsvpSummary({ ...toFormState(), selectedActivities: [NOT_INTERESTED_ACTIVITY] });
    expect(s.afterWeddingDetails.notInterested).toBe(true);
  });
});
