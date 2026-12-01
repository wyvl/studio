// The read-only RSVP summary shown in view mode (RSVPViewState), derived from the form state.
import { formatGuestNames, getActivityDetails, isNotInterested, type RSVPFormState } from "./rsvpForm";

const yesNo = (value: boolean | null) => (value === null ? "Not answered" : value ? "Yes" : "No");

export function buildRsvpSummary(form: RSVPFormState) {
  const guestNameLabel = formatGuestNames(form.guests);
  return {
    guestNameLabel,
    attendanceText: form.attendanceStatus ? "Attending" : "Not attending",
    guestsText: form.attendanceStatus ? (guestNameLabel ?? "No guests listed") : "Not attending",
    travelDetails: {
      flightArrival: form.flightArrival || "Not provided",
      hotelAddress: form.hotelAddress || "Not provided",
      needsShuttle: form.needsShuttle,
    },
    afterWeddingDetails: {
      joiningAfterWeddingActivities: yesNo(form.joinAfterWeddingActivities),
      groupDinner: yesNo(form.joinGroupDinner),
      activities: getActivityDetails(form.selectedActivities),
      notInterested: isNotInterested(form.selectedActivities),
    },
  };
}
