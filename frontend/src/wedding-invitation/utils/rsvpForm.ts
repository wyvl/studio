// The RSVP form's pure logic: its state shape, the slide sequence, per-slide validation,
// AEST date conversion and the payload sent to the rsvp endpoint. RSVPForm owns the React state.
import type { GuestInput } from "../components/Questions";
import { ACTIVITY_OPTIONS, NOT_INTERESTED_ACTIVITY } from "../data/rsvpActivities";

export interface RSVPFormPayload {
  isSubmitted: boolean;
  attendanceStatus: boolean;
  email: string;
  phone: string;
  notes: string;
  hotelAddress: string;
  flightArrival: string;
  needsShuttle: boolean;
  joinAfterWeddingActivities: boolean;
  joinGroupDinner: boolean;
  selectedActivities: string[];
  guests: GuestInput[];
}

// What the form edits: like the payload, but questions can still be unanswered (null).
export interface RSVPFormState {
  attendanceStatus: boolean | null;
  email: string;
  phone: string;
  notes: string;
  hotelAddress: string;
  flightArrival: string;
  needsShuttle: boolean;
  joinAfterWeddingActivities: boolean | null;
  joinGroupDinner: boolean | null;
  selectedActivities: string[];
  guests: GuestInput[];
}

export type SlideId =
  | "attendance"
  | "contact"
  | "guests"
  | "travel"
  | "afterWedding"
  | "activities"
  | "notes"
  | "success";

export type ValidationErrorKey =
  | "attendance"
  | "email"
  | "guestDetails"
  | "afterWedding"
  | "groupDinner"
  | "selectedActivities";

export type ValidationErrors = Record<ValidationErrorKey, string>;

export const EMPTY_ERRORS: ValidationErrors = {
  attendance: "",
  email: "",
  guestDetails: "",
  afterWedding: "",
  groupDinner: "",
  selectedActivities: ""
};

export const SLIDE_ORDER: SlideId[] = ["attendance", "contact", "guests", "travel", "afterWedding", "activities", "notes"];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Brisbane / Cairns time (no daylight saving).
const AEST_OFFSET_HOURS = 10;

export const createGuest = (): GuestInput => ({
  name: "",
  type: "adult",
  dietaryRequirement: ""
});

const createInitialFormState = (): RSVPFormState => ({
  attendanceStatus: null,
  email: "",
  phone: "",
  notes: "",
  hotelAddress: "",
  flightArrival: "",
  needsShuttle: false,
  joinAfterWeddingActivities: null,
  joinGroupDinner: null,
  selectedActivities: [],
  guests: [createGuest()]
});

const padTwo = (value: number): string => String(value).padStart(2, "0");

// ISO timestamp → the "YYYY-MM-DDTHH:mm" value of a datetime-local input, in AEST.
const convertIsoToAESTLocalInput = (value: string): string => {
  if (!value) return "";
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) {
    return value;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const aestDate = new Date(date.getTime() + AEST_OFFSET_HOURS * 60 * 60 * 1000);
  const year = aestDate.getUTCFullYear();
  const month = padTwo(aestDate.getUTCMonth() + 1);
  const day = padTwo(aestDate.getUTCDate());
  const hour = padTwo(aestDate.getUTCHours());
  const minute = padTwo(aestDate.getUTCMinutes());
  return `${year}-${month}-${day}T${hour}:${minute}`;
};

// A datetime-local value read as AEST → ISO timestamp.
const convertAESTLocalToIso = (value: string): string => {
  if (!value) return "";
  const [datePart, timePart] = value.split("T");
  if (!datePart || !timePart) return "";

  const [yearText, monthText, dayText] = datePart.split("-");
  const [hourText, minuteText] = timePart.split(":");
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const hour = Number(hourText);
  const minute = Number(minuteText);

  if ([year, month, day, hour, minute].some((segment) => Number.isNaN(segment))) {
    return "";
  }

  const utcTimestamp = Date.UTC(year, month - 1, day, hour - AEST_OFFSET_HOURS, minute);
  return new Date(utcTimestamp).toISOString();
};

export const toFormState = (data?: RSVPFormPayload): RSVPFormState => {
  if (!data) {
    return createInitialFormState();
  }

  const joinAfterWeddingActivities = data.joinAfterWeddingActivities ?? null;

  return {
    attendanceStatus: data.attendanceStatus,
    email: data.email ?? "",
    phone: data.phone ?? "",
    notes: data.notes ?? "",
    hotelAddress: data.hotelAddress ?? "",
    flightArrival: convertIsoToAESTLocalInput(data.flightArrival ?? ""),
    needsShuttle: data.needsShuttle,
    joinAfterWeddingActivities,
    joinGroupDinner: joinAfterWeddingActivities ? (data.joinGroupDinner ?? null) : null,
    selectedActivities: joinAfterWeddingActivities ? (data.selectedActivities ?? []) : [],
    guests: (data.guests ?? []).length > 0
      ? data.guests.map((guest) => ({
          name: guest.name ?? "",
          type: guest.type ?? "adult",
          dietaryRequirement: guest.dietaryRequirement ?? ""
        }))
      : [createGuest()]
  };
};

export const formatGuestNames = (guests: GuestInput[]): string | null => {
  const names = guests.map((guest) => guest.name.trim()).filter(Boolean);

  if (names.length === 0) return null;
  if (names.length === 1) return names[0];
  if (names.length === 2) return names.join(" & ");

  const lastName = names[names.length - 1];
  return `${names.slice(0, -1).join(", ")} & ${lastName}`;
};

const normalizeSelectedActivities = (selectedActivities: string[]): string[] => {
  if (selectedActivities.includes(NOT_INTERESTED_ACTIVITY)) {
    return [NOT_INTERESTED_ACTIVITY];
  }

  return selectedActivities.filter(Boolean);
};

// "I am not interested" is exclusive: ticking it clears the rest, ticking anything else clears it.
export const nextSelectedActivities = (previous: string[], selected: string[]): string[] => {
  const hasNotInterested = selected.includes(NOT_INTERESTED_ACTIVITY);
  const hadNotInterested = previous.includes(NOT_INTERESTED_ACTIVITY);

  if (hasNotInterested && !hadNotInterested) return [NOT_INTERESTED_ACTIVITY];
  if (hasNotInterested && hadNotInterested) return selected.filter((value) => value !== NOT_INTERESTED_ACTIVITY);
  return selected;
};

export const isNotInterested = (selectedActivities: string[]): boolean =>
  selectedActivities.includes(NOT_INTERESTED_ACTIVITY);

export const getActivityDetails = (selectedActivities: string[]): { name: string; date?: string }[] =>
  normalizeSelectedActivities(selectedActivities).map((selectedValue) => {
    const matchingOption = ACTIVITY_OPTIONS.find((option) => option.value === selectedValue);
    const date = matchingOption && "date" in matchingOption ? matchingOption.date : undefined;

    return {
      name: (matchingOption?.label ?? selectedValue).split("(")[0].trim(),
      date
    };
  });

export const getVisibleSlides = (form: RSVPFormState): SlideId[] => {
  if (form.attendanceStatus === false) {
    return ["attendance", "notes"];
  }

  const slides: SlideId[] = ["attendance", "contact", "guests", "travel", "afterWedding"];

  if (form.joinAfterWeddingActivities === true) {
    slides.push("activities");
  }

  slides.push("notes");
  return slides;
};

export interface SlideCheck {
  valid: boolean;
  // The error to bring into view once it renders.
  scrollTo?: ValidationErrorKey;
  // Error messages to set ("" clears one).
  errors: Partial<ValidationErrors>;
  // Per-guest name errors to replace the current ones with, when the slide decides them.
  guestNameErrors?: string[];
}

const GUEST_NAME_ERROR = "Please provide a name for each guest.";

export const checkSlide = (slideId: SlideId, form: RSVPFormState): SlideCheck => {
  const fail = (key: ValidationErrorKey, message: string, extra: Partial<SlideCheck> = {}): SlideCheck => ({
    valid: false,
    scrollTo: key,
    errors: { [key]: message },
    ...extra
  });

  switch (slideId) {
    case "attendance":
      if (form.attendanceStatus === null) return fail("attendance", "Please choose whether you will be joining us.");
      return { valid: true, errors: { attendance: "" } };
    case "contact":
      if (!EMAIL_REGEX.test(form.email.trim())) return fail("email", "Please enter a valid email address.");
      return { valid: true, errors: { email: "" } };
    case "guests": {
      if (form.guests.length === 0) return fail("guestDetails", GUEST_NAME_ERROR, { guestNameErrors: [] });
      const guestNameErrors = form.guests.map((guest) => (guest.name.trim().length === 0 ? GUEST_NAME_ERROR : ""));
      // The per-guest messages show under each name; the slide-level one stays clear.
      if (guestNameErrors.some(Boolean)) return fail("guestDetails", "", { guestNameErrors });
      return { valid: true, errors: { guestDetails: "" }, guestNameErrors: [] };
    }
    case "afterWedding":
      if (form.joinAfterWeddingActivities === null) {
        return fail("afterWedding", "Please choose whether your group wants to join our after wedding activities.");
      }
      return { valid: true, errors: { afterWedding: "" } };
    case "activities":
      if (form.joinGroupDinner === null) {
        return fail("groupDinner", "Please let us know whether your group wants to join the group dinner.");
      }
      if (form.selectedActivities.length === 0) {
        return fail("selectedActivities", "Please select at least one activity.", {
          errors: { groupDinner: "", selectedActivities: "Please select at least one activity." }
        });
      }
      return { valid: true, errors: { groupDinner: "", selectedActivities: "" } };
    case "travel":
    case "notes":
    case "success":
      return { valid: true, errors: {} };
  }
};

// The payload to submit; assumes the visible slides have been validated.
export const buildRsvpPayload = (form: RSVPFormState & { attendanceStatus: boolean }): RSVPFormPayload => {
  const joinAfterWeddingActivities = form.attendanceStatus ? form.joinAfterWeddingActivities === true : false;

  return {
    isSubmitted: true,
    attendanceStatus: form.attendanceStatus,
    email: form.email.trim(),
    phone: form.phone.trim(),
    notes: form.notes.trim(),
    hotelAddress: form.hotelAddress.trim(),
    flightArrival: convertAESTLocalToIso(form.flightArrival),
    needsShuttle: form.needsShuttle,
    joinAfterWeddingActivities,
    joinGroupDinner: joinAfterWeddingActivities ? form.joinGroupDinner === true : false,
    selectedActivities: joinAfterWeddingActivities ? normalizeSelectedActivities(form.selectedActivities) : [],
    guests: form.attendanceStatus
      ? form.guests.map((guest) => ({
          name: guest.name.trim(),
          type: guest.type,
          dietaryRequirement: guest.dietaryRequirement.trim()
        }))
      : []
  };
};
