import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import type { GuestInput } from "./Questions";
import { clearInviteCode } from "../utils/inviteCode";
import RSVPInitialState from "./RSVPInitialState";
import RSVPViewState from "./RSVPViewState";
import RSVPEditState from "./RSVPEditState";

export type { GuestInput, GuestType } from "./Questions";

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

interface RSVPFormProps {
  onSubmit: (payload: RSVPFormPayload) => Promise<boolean>;
  prefillData?: RSVPFormPayload;
  inviteErrorMessage?: string | null;
}

interface RSVPFormState {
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

type FormMode = "initial" | "view" | "edit";

type SlideId =
  | "attendance"
  | "contact"
  | "guests"
  | "travel"
  | "afterWedding"
  | "activities"
  | "notes"
  | "success";

type ValidationErrorKey =
  | "attendance"
  | "email"
  | "guestDetails"
  | "afterWedding"
  | "groupDinner"
  | "selectedActivities";

type SubmitMessage = { type: "success" | "error"; text: string } | null;
type ErrorRefMap = Record<ValidationErrorKey, RefObject<HTMLParagraphElement | null>>;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NOT_INTERESTED_ACTIVITY = "notInterested";
const RSVP_DUE_DATE_LABEL = "the due date";
const CARD_FLIP_DURATION_MS = 460;
const CARD_FLIP_SWAP_DELAY_MS = CARD_FLIP_DURATION_MS / 2;
const VIEW_MODE_REDIRECT_SECONDS = 5;
const SLIDE_ORDER: SlideId[] = ["attendance", "contact", "guests", "travel", "afterWedding", "activities", "notes"];
const ACTIVITY_OPTIONS = [
  {
    label: "Hot Balloon (, approx. $495 per person with breakfast and transportation)",
    date: "07 Sept, Monday Early Morning",
    price: "$445.50 | was 495 | if 10+ ppl",
    description: "Enjoy a breathtaking hot air balloon ride over the picturesque landscapes of Cairns, followed by a delightful breakfast and convenient transportation back to your accommodation.",
    value: "hotBalloon",
    link: "https://www.hotair.com.au/"
  },
  {
    label: "National Park with River Drift (07 Sept, Monday Afternoon, approx. $145 per person)",
    date: "07 Sept, Monday Afternoon",
    price: "$155 | private group of 10",
    description: "Explore the stunning national park with a thrilling river drift experience, perfect for nature lovers and adventure seekers.",
    value: "nationalParkRiverDrift", 
    link: "https://backcountrybliss.com.au/tours/river-drift-snorkelling/"
  },
  {
    label: "Reef Magic Great Barrier Reef Tour Snorkel & Diving (08 Sept, Tuesday full day, $360 adult $185 child (4-14), free for infant (0-3). Snorkel and Lunch included. Optional extras such as Deep Diving. More details: https://www.reefmagic.com.au/)",
    date: "08 Sept, Tuesday full day",
    price: {
      adult: "$288 (was $360)",
      child: "$156 (was $195)",
      infant: "free (0-3)"
    },
    description: "Experience the beauty of the Great Barrier Reef with a thrilling snorkeling and diving adventure, complete with snorkel and lunch included.",
    value: "reefMagicTour", 
    link: "https://www.reefmagic.com.au/"
  },
  {
    label: "I am not interested.",
    value: NOT_INTERESTED_ACTIVITY
  }
] as const;

const MODE_BUTTON_CLASS =
  "rounded-lg border border-stone-300 bg-white/80 px-4 py-2 text-sm text-stone-700 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-60";

const createGuest = (): GuestInput => ({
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

const convertIsoToAESTLocalInput = (value: string): string => {
  if (!value) return "";
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) {
    return value;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const aestDate = new Date(date.getTime() + (10 * 60 * 60 * 1000));
  const year = aestDate.getUTCFullYear();
  const month = padTwo(aestDate.getUTCMonth() + 1);
  const day = padTwo(aestDate.getUTCDate());
  const hour = padTwo(aestDate.getUTCHours());
  const minute = padTwo(aestDate.getUTCMinutes());
  return `${year}-${month}-${day}T${hour}:${minute}`;
};

const toFormState = (data?: RSVPFormPayload): RSVPFormState => {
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

const formatGuestNames = (guests: GuestInput[]): string | null => {
  const names = guests.map((guest) => guest.name.trim()).filter(Boolean);

  if (names.length === 0) return null;
  if (names.length === 1) return names[0];
  if (names.length === 2) return names.join(" & ");

  const lastName = names[names.length - 1];
  return `${names.slice(0, -1).join(", ")} & ${lastName}`;
};

const getActivityDetails = (selectedActivities: string[]): { name: string; date?: string }[] => {
  const normalizedActivities = normalizeSelectedActivities(selectedActivities);

  return normalizedActivities.map((selectedValue) => {
    const matchingOption = ACTIVITY_OPTIONS.find((option) => option.value === selectedValue);
    const date = matchingOption && "date" in matchingOption ? matchingOption.date : undefined;

    return {
      name: (matchingOption?.label ?? selectedValue).split("(")[0].trim(),
      date
    };
  });
};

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

  const utcTimestamp = Date.UTC(year, month - 1, day, hour - 10, minute);
  return new Date(utcTimestamp).toISOString();
};

const normalizeSelectedActivities = (selectedActivities: string[]): string[] => {
  if (selectedActivities.includes(NOT_INTERESTED_ACTIVITY)) {
    return [NOT_INTERESTED_ACTIVITY];
  }

  return selectedActivities.filter(Boolean);
};

const getVisibleSlides = (form: RSVPFormState): SlideId[] => {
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

const RSVPForm: React.FC<RSVPFormProps> = ({ onSubmit, prefillData, inviteErrorMessage }) => {
  const initialMode = prefillData?.isSubmitted ? "view" : "initial";
  const [form, setForm] = useState<RSVPFormState>(() => toFormState(prefillData));
  const [mode, setMode] = useState<FormMode>(initialMode);
  const [renderedMode, setRenderedMode] = useState<FormMode>(initialMode);
  const [hasSubmittedRsvp, setHasSubmittedRsvp] = useState(Boolean(prefillData?.isSubmitted));
  const [isModeTransitioning, setIsModeTransitioning] = useState(false);
  const [errors, setErrors] = useState<Record<ValidationErrorKey, string>>({
    attendance: "",
    email: "",
    guestDetails: "",
    afterWedding: "",
    groupDinner: "",
    selectedActivities: ""
  });
  const [guestNameErrors, setGuestNameErrors] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState<SubmitMessage>(null);
  const [currentSlide, setCurrentSlide] = useState<SlideId>("attendance");
  const [renderedSlide, setRenderedSlide] = useState<SlideId>("attendance");
  const [slideDirection, setSlideDirection] = useState<"forward" | "backward">("forward");
  const [isSlideVisible, setIsSlideVisible] = useState(true);
  const [isDirty, setIsDirty] = useState(false);
  const [secondsUntilViewMode, setSecondsUntilViewMode] = useState(VIEW_MODE_REDIRECT_SECONDS);
  const cardRef = useRef<HTMLElement | null>(null);
  const transitionTimeoutRef = useRef<number | null>(null);
  const modeSwapTimeoutRef = useRef<number | null>(null);
  const modeTransitionTimeoutRef = useRef<number | null>(null);
  const successRedirectTimeoutRef = useRef<number | null>(null);
  const pendingErrorScrollRef = useRef<ValidationErrorKey | null>(null);
  const attendanceErrorRef = useRef<HTMLParagraphElement | null>(null);
  const emailErrorRef = useRef<HTMLParagraphElement | null>(null);
  const guestDetailsErrorRef = useRef<HTMLParagraphElement | null>(null);
  const afterWeddingErrorRef = useRef<HTMLParagraphElement | null>(null);
  const groupDinnerErrorRef = useRef<HTMLParagraphElement | null>(null);
  const selectedActivitiesErrorRef = useRef<HTMLParagraphElement | null>(null);
  const errorRefs: ErrorRefMap = {
    attendance: attendanceErrorRef,
    email: emailErrorRef,
    guestDetails: guestDetailsErrorRef,
    afterWedding: afterWeddingErrorRef,
    groupDinner: groupDinnerErrorRef,
    selectedActivities: selectedActivitiesErrorRef
  };
  const handleResetInvite = () => {
    clearInviteCode();
  };

  const scrollCardToTop = useCallback(() => {
    cardRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }, []);

  const resetEditViewState = useCallback(() => {
    pendingErrorScrollRef.current = null;
    setCurrentSlide("attendance");
    setRenderedSlide("attendance");
    setIsSlideVisible(true);
    setSlideDirection("forward");
    setSecondsUntilViewMode(VIEW_MODE_REDIRECT_SECONDS);
  }, []);

  const changeMode = useCallback((nextMode: FormMode) => {
    if (nextMode === mode) {
      return;
    }

    if (nextMode !== "edit" || currentSlide === "success") {
      resetEditViewState();
    }

    setSubmitMessage(null);
    setMode(nextMode);
  }, [currentSlide, mode, resetEditViewState]);

  const scrollToError = (element: HTMLParagraphElement | null) => {
    if (!element) return;

    requestAnimationFrame(() => {
      element.focus({ preventScroll: true });
      element.scrollIntoView({
        behavior: "smooth",
        block: "center"
      });
    });
  };

  useEffect(() => {
    if (!pendingErrorScrollRef.current) {
      return;
    }

    const errorKey = pendingErrorScrollRef.current;
    const hasError = errorKey === "guestDetails"
      ? Boolean(errors.guestDetails) || guestNameErrors.some(Boolean)
      : Boolean(errors[errorKey]);

    if (hasError) {
      switch (errorKey) {
        case "attendance":
          scrollToError(attendanceErrorRef.current);
          break;
        case "email":
          scrollToError(emailErrorRef.current);
          break;
        case "guestDetails":
          scrollToError(guestDetailsErrorRef.current);
          break;
        case "afterWedding":
          scrollToError(afterWeddingErrorRef.current);
          break;
        case "groupDinner":
          scrollToError(groupDinnerErrorRef.current);
          break;
        case "selectedActivities":
          scrollToError(selectedActivitiesErrorRef.current);
          break;
      }
      pendingErrorScrollRef.current = null;
    }
  }, [errors, guestNameErrors]);

  useEffect(() => {
    const nextMode = prefillData?.isSubmitted ? "view" : "initial";
    const nextForm = toFormState(prefillData);

    if (modeSwapTimeoutRef.current !== null) {
      window.clearTimeout(modeSwapTimeoutRef.current);
      modeSwapTimeoutRef.current = null;
    }

    if (modeTransitionTimeoutRef.current !== null) {
      window.clearTimeout(modeTransitionTimeoutRef.current);
      modeTransitionTimeoutRef.current = null;
    }

    if (successRedirectTimeoutRef.current !== null) {
      window.clearTimeout(successRedirectTimeoutRef.current);
      successRedirectTimeoutRef.current = null;
    }

    setForm(nextForm);
    setMode(nextMode);
    setRenderedMode(nextMode);
    setHasSubmittedRsvp(Boolean(prefillData?.isSubmitted));
    setIsModeTransitioning(false);
    setErrors({
      attendance: "",
      email: "",
      guestDetails: "",
      afterWedding: "",
      groupDinner: "",
      selectedActivities: ""
    });
    setGuestNameErrors([]);
    setSubmitMessage(null);
    setIsDirty(false);
    setSecondsUntilViewMode(VIEW_MODE_REDIRECT_SECONDS);
    setCurrentSlide("attendance");
    setRenderedSlide("attendance");
    setIsSlideVisible(true);
  }, [prefillData]);

  useEffect(() => {
    return () => {
      if (transitionTimeoutRef.current !== null) {
        window.clearTimeout(transitionTimeoutRef.current);
      }

      if (modeSwapTimeoutRef.current !== null) {
        window.clearTimeout(modeSwapTimeoutRef.current);
      }

      if (modeTransitionTimeoutRef.current !== null) {
        window.clearTimeout(modeTransitionTimeoutRef.current);
      }

      if (successRedirectTimeoutRef.current !== null) {
        window.clearTimeout(successRedirectTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isDirty || currentSlide === "success") {
      return;
    }

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [currentSlide, isDirty]);

  useEffect(() => {
    const visibleSlides = getVisibleSlides(form);

    if (currentSlide !== "success" && !visibleSlides.includes(currentSlide)) {
      setCurrentSlide(visibleSlides[visibleSlides.length - 1]);
    }
  }, [currentSlide, form]);

  useEffect(() => {
    if (currentSlide === renderedSlide) {
      return;
    }

    if (transitionTimeoutRef.current !== null) {
      window.clearTimeout(transitionTimeoutRef.current);
    }

    setIsSlideVisible(false);

    transitionTimeoutRef.current = window.setTimeout(() => {
      setRenderedSlide(currentSlide);
      setIsSlideVisible(true);
      transitionTimeoutRef.current = null;
    }, 180);
  }, [currentSlide, renderedSlide]);

  useEffect(() => {
    if (mode === renderedMode) {
      return;
    }

    scrollCardToTop();

    if (modeSwapTimeoutRef.current !== null) {
      window.clearTimeout(modeSwapTimeoutRef.current);
    }

    if (modeTransitionTimeoutRef.current !== null) {
      window.clearTimeout(modeTransitionTimeoutRef.current);
    }

    setIsModeTransitioning(true);

    modeSwapTimeoutRef.current = window.setTimeout(() => {
      setRenderedMode(mode);
      modeSwapTimeoutRef.current = null;
    }, CARD_FLIP_SWAP_DELAY_MS);

    modeTransitionTimeoutRef.current = window.setTimeout(() => {
      setIsModeTransitioning(false);
      modeTransitionTimeoutRef.current = null;
    }, CARD_FLIP_DURATION_MS);
  }, [mode, renderedMode, scrollCardToTop]);

  useEffect(() => {
    if (mode !== "edit" || currentSlide !== "success") {
      if (successRedirectTimeoutRef.current !== null) {
        window.clearTimeout(successRedirectTimeoutRef.current);
        successRedirectTimeoutRef.current = null;
      }

      if (secondsUntilViewMode !== VIEW_MODE_REDIRECT_SECONDS) {
        setSecondsUntilViewMode(VIEW_MODE_REDIRECT_SECONDS);
      }

      return;
    }

    if (secondsUntilViewMode <= 0) {
      changeMode("view");
      return;
    }

    successRedirectTimeoutRef.current = window.setTimeout(() => {
      setSecondsUntilViewMode((previousSeconds) => previousSeconds - 1);
      successRedirectTimeoutRef.current = null;
    }, 1000);

    return () => {
      if (successRedirectTimeoutRef.current !== null) {
        window.clearTimeout(successRedirectTimeoutRef.current);
        successRedirectTimeoutRef.current = null;
      }
    };
  }, [changeMode, currentSlide, mode, secondsUntilViewMode]);

  const setFieldError = (key: ValidationErrorKey, message: string) => {
    setErrors((prev) => ({ ...prev, [key]: message }));
  };

  const clearFieldError = (key: ValidationErrorKey) => {
    setErrors((prev) => {
      if (!prev[key]) return prev;
      return { ...prev, [key]: "" };
    });
  };

  const updateForm = <K extends keyof RSVPFormState>(key: K, value: RSVPFormState[K]) => {
    setIsDirty(true);
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleGuestChange = <K extends keyof GuestInput>(
    index: number,
    key: K,
    value: GuestInput[K]
  ) => {
    setIsDirty(true);
    clearFieldError("guestDetails");
    if (key === "name") {
      setGuestNameErrors((prev) => {
        if (!prev[index]) return prev;

        const nextErrors = [...prev];
        nextErrors[index] = "";
        return nextErrors;
      });
    }
    setForm((prev) => {
      const nextGuests = [...prev.guests];
      nextGuests[index] = { ...nextGuests[index], [key]: value };
      return { ...prev, guests: nextGuests };
    });
  };

  const handleAttendanceChange = (value: boolean) => {
    clearFieldError("attendance");
    updateForm("attendanceStatus", value);
  };

  const handleAfterWeddingChange = (value: boolean) => {
    clearFieldError("afterWedding");
    clearFieldError("groupDinner");
    clearFieldError("selectedActivities");
    setIsDirty(true);
    setForm((prev) => ({
      ...prev,
      joinAfterWeddingActivities: value,
      joinGroupDinner: value ? prev.joinGroupDinner : null,
      selectedActivities: value ? prev.selectedActivities : []
    }));
  };

  const handleGroupDinnerChange = (value: boolean) => {
    clearFieldError("groupDinner");
    updateForm("joinGroupDinner", value);
  };

  const handleSelectedActivitiesChange = (selectedActivities: string[]) => {
    clearFieldError("selectedActivities");

    const hasNotInterested = selectedActivities.includes(NOT_INTERESTED_ACTIVITY);
    const hadNotInterested = form.selectedActivities.includes(NOT_INTERESTED_ACTIVITY);

    let nextSelectedActivities: string[];

    if (hasNotInterested && !hadNotInterested) {
      // User just checked "I am not interested" - clear all other options
      nextSelectedActivities = [NOT_INTERESTED_ACTIVITY];
    } else if (!hasNotInterested && hadNotInterested) {
      // User just unchecked "I am not interested" - keep remaining selections
      nextSelectedActivities = selectedActivities;
    } else if (hasNotInterested && hadNotInterested) {
      // "I am not interested" was already checked, user is selecting another option
      // Remove "I am not interested" and keep the newly selected option
      nextSelectedActivities = selectedActivities.filter((value) => value !== NOT_INTERESTED_ACTIVITY);
    } else {
      // Regular case: user is selecting normal options without "I am not interested"
      nextSelectedActivities = selectedActivities;
    }

    updateForm("selectedActivities", nextSelectedActivities);
  };

  const handleAddGuest = () => {
    clearFieldError("guestDetails");
    setGuestNameErrors((prev) => [...prev, ""]);
    updateForm("guests", [...form.guests, createGuest()]);
  };

  const handleRemoveGuest = (index: number) => {
    clearFieldError("guestDetails");
    setGuestNameErrors((prev) => prev.filter((_, guestIndex) => guestIndex !== index));
    updateForm(
      "guests",
      form.guests.filter((_, guestIndex) => guestIndex !== index)
    );
  };

  const validateSlide = (slideId: SlideId): boolean => {
    switch (slideId) {
      case "attendance":
        if (form.attendanceStatus === null) {
          pendingErrorScrollRef.current = "attendance";
          setFieldError("attendance", "Please choose whether you will be joining us.");
          return false;
        }
        clearFieldError("attendance");
        return true;
      case "contact":
        if (!EMAIL_REGEX.test(form.email.trim())) {
          pendingErrorScrollRef.current = "email";
          setFieldError("email", "Please enter a valid email address.");
          return false;
        }
        clearFieldError("email");
        return true;
      case "guests":
        if (form.guests.length === 0) {
          pendingErrorScrollRef.current = "guestDetails";
          setFieldError("guestDetails", "Please provide a name for each guest.");
          setGuestNameErrors([]);
          return false;
        }

        {
          const nextGuestNameErrors = form.guests.map((guest) =>
            guest.name.trim().length === 0 ? "Please provide a name for each guest." : ""
          );

          if (nextGuestNameErrors.some(Boolean)) {
            pendingErrorScrollRef.current = "guestDetails";
            clearFieldError("guestDetails");
            setGuestNameErrors(nextGuestNameErrors);
            return false;
          }
        }

        setGuestNameErrors([]);
        clearFieldError("guestDetails");
        return true;
      case "afterWedding":
        if (form.joinAfterWeddingActivities === null) {
          pendingErrorScrollRef.current = "afterWedding";
          setFieldError("afterWedding", "Please choose whether your group wants to join our after wedding activities.");
          return false;
        }
        clearFieldError("afterWedding");
        return true;
      case "activities":
        if (form.joinGroupDinner === null) {
          pendingErrorScrollRef.current = "groupDinner";
          setFieldError("groupDinner", "Please let us know whether your group wants to join the group dinner.");
          return false;
        }

        clearFieldError("groupDinner");

        if (form.selectedActivities.length === 0) {
          pendingErrorScrollRef.current = "selectedActivities";
          setFieldError("selectedActivities", "Please select at least one activity.");
          return false;
        }

        clearFieldError("selectedActivities");
        return true;
      case "travel":
      case "notes":
      case "success":
        return true;
    }
  };

  const validateVisibleSlides = (): boolean => {
    const visibleSlides = getVisibleSlides(form);

    for (const slideId of visibleSlides) {
      if (!validateSlide(slideId)) {
        if (slideId !== currentSlide) {
          setSlideDirection(SLIDE_ORDER.indexOf(slideId) < SLIDE_ORDER.indexOf(currentSlide) ? "backward" : "forward");
          setCurrentSlide(slideId);
        }
        return false;
      }
    }

    return true;
  };

  const goToSlide = (targetSlide: SlideId) => {
    if (targetSlide === currentSlide) {
      return;
    }

    setSlideDirection(SLIDE_ORDER.indexOf(targetSlide) < SLIDE_ORDER.indexOf(currentSlide) ? "backward" : "forward");
    setCurrentSlide(targetSlide);

    if (mode === "edit") {
      scrollCardToTop();
    }
  };

  const handleNext = () => {
    if (!validateSlide(currentSlide)) {
      return;
    }

    const visibleSlides = getVisibleSlides(form);
    const currentIndex = visibleSlides.indexOf(currentSlide);
    const nextSlide = visibleSlides[currentIndex + 1];

    if (nextSlide) {
      goToSlide(nextSlide);
    }
  };

  const handleBack = () => {
    const visibleSlides = getVisibleSlides(form);
    const currentIndex = visibleSlides.indexOf(currentSlide);
    const previousSlide = visibleSlides[currentIndex - 1];

    if (previousSlide) {
      goToSlide(previousSlide);
    }
  };

  const submitForm = async () => {
    setSubmitMessage(null);

    if (!validateVisibleSlides()) {
      return;
    }

    if (form.attendanceStatus === null) {
      return;
    }

    const joinAfterWeddingActivities = form.attendanceStatus ? form.joinAfterWeddingActivities === true : false;
    const selectedActivities = joinAfterWeddingActivities ? normalizeSelectedActivities(form.selectedActivities) : [];
    const joinGroupDinner = joinAfterWeddingActivities ? form.joinGroupDinner === true : false;

    const payload: RSVPFormPayload = {
      isSubmitted: true,
      attendanceStatus: form.attendanceStatus,
      email: form.email.trim(),
      phone: form.phone.trim(),
      notes: form.notes.trim(),
      hotelAddress: form.hotelAddress.trim(),
      flightArrival: convertAESTLocalToIso(form.flightArrival),
      needsShuttle: form.needsShuttle,
      joinAfterWeddingActivities,
      joinGroupDinner,
      selectedActivities,
      guests: form.attendanceStatus
        ? form.guests.map((guest) => ({
            name: guest.name.trim(),
            type: guest.type,
            dietaryRequirement: guest.dietaryRequirement.trim()
          }))
        : []
    };

    setIsSubmitting(true);
    try {
      const isSuccess = await onSubmit(payload);
      if (isSuccess) {
        setSubmitMessage({ type: "success", text: "Submitted successfully." });
        setHasSubmittedRsvp(true);
        setIsDirty(false);
        setSecondsUntilViewMode(VIEW_MODE_REDIRECT_SECONDS);
        setSlideDirection("forward");
        setCurrentSlide("success");
      } else {
        setSubmitMessage({ type: "error", text: "Something went wrong. Please try again." });
      }
    } catch {
      setSubmitMessage({ type: "error", text: "Something went wrong. Please try again." });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
  };

  const visibleSlides = getVisibleSlides(form);
  const currentSlideIndex = visibleSlides.indexOf(currentSlide);
  const guestNameLabel = formatGuestNames(form.guests);
  const attendanceText = form.attendanceStatus ? "Attending" : "Not attending";
  const guestsText = form.attendanceStatus ? (guestNameLabel ?? "No guests listed") : "Not attending";
  const travelDetails = {
    flightArrival: form.flightArrival || "Not provided",
    hotelAddress: form.hotelAddress || "Not provided",
    needsShuttle: form.needsShuttle
  }
  const activityDetails = getActivityDetails(form.selectedActivities);
  const afterWeddingDetails = {
    joiningAfterWeddingActivities: form.joinAfterWeddingActivities === null ? "Not answered" : form.joinAfterWeddingActivities ? "Yes" : "No",
    groupDinner: form.joinGroupDinner === null ? "Not answered" : form.joinGroupDinner ? "Yes" : "No",
    activities: activityDetails,
    notInterested: form.selectedActivities.includes(NOT_INTERESTED_ACTIVITY)
  }
  const isFirstSlide = currentSlideIndex <= 0;
  const isLastSlide = currentSlide === "notes";
  const slideTransitionClass = isSlideVisible
    ? "opacity-100 translate-x-0"
    : slideDirection === "forward"
      ? "opacity-0 translate-x-6"
      : "opacity-0 -translate-x-6";
  const inviteErrorContent = inviteErrorMessage ? (
    <div className="flex min-h-[calc(100dvh-3rem)] flex-col items-center justify-center rounded-2xl border border-red-100 bg-white/80 p-6 text-center shadow-sm backdrop-blur-sm sm:min-h-[calc(100dvh-4rem)] md:p-8 lg:min-h-[calc(100dvh-5rem)]">
      <p className="mb-3 text-sm uppercase tracking-[0.2em] text-red-500">RSVP unavailable</p>
      <h2 className="mb-3 text-3xl font-light tracking-wide text-stone-700 md:text-4xl">Invite code not found</h2>
      <p className="max-w-xl text-stone-500">{inviteErrorMessage}</p>
      <button
        type="button"
        onClick={handleResetInvite}
        className="mt-8 rounded-lg bg-stone-500 px-6 py-2.5 text-white hover:bg-stone-600 disabled:cursor-not-allowed disabled:opacity-60"
      >
        Try another invite code
      </button>
    </div>
  ) : null;

  const renderModeContent = () => {
    if (renderedMode === "initial") {
      return (
        <RSVPInitialState
          hasSubmittedRsvp={hasSubmittedRsvp}
          dueDateLabel={RSVP_DUE_DATE_LABEL}
          onViewRsvp={() => changeMode("view")}
          onRsvpNow={() => changeMode("edit")}
          modeButtonClass={MODE_BUTTON_CLASS}
        />
      );
    }

    if (renderedMode === "view") {
      return (
        <RSVPViewState
          guestNameLabel={guestNameLabel}
          attendanceText={attendanceText}
          guestsText={guestsText}
          guests={form.guests}
          travelDetails={travelDetails}
          afterWeddingDetails={afterWeddingDetails}
          formEmail={form.email}
          formPhone={form.phone}
          formNotes={form.notes}
          onNotGuest={clearInviteCode}
          onUpdateRsvp={() => changeMode("edit")}
        />
      );
    }

    return (
      <RSVPEditState
        renderedSlide={renderedSlide}
        slideTransitionClass={slideTransitionClass}
        guestNameLabel={guestNameLabel}
        form={form}
        guestNameErrors={guestNameErrors}
        errors={errors}
        errorRefs={errorRefs}
        isSubmitting={isSubmitting}
        isFirstSlide={isFirstSlide}
        isLastSlide={isLastSlide}
        currentSlide={currentSlide}
        submitMessage={submitMessage}
        hasSubmittedRsvp={hasSubmittedRsvp}
        secondsUntilViewMode={secondsUntilViewMode}
        modeButtonClass={MODE_BUTTON_CLASS}
        activityOptions={ACTIVITY_OPTIONS}
        onNotGuest={clearInviteCode}
        onAttendanceChange={handleAttendanceChange}
        onAfterWeddingChange={handleAfterWeddingChange}
        onGroupDinnerChange={handleGroupDinnerChange}
        onSelectedActivitiesChange={handleSelectedActivitiesChange}
        onGuestChange={handleGuestChange}
        onAddGuest={handleAddGuest}
        onRemoveGuest={handleRemoveGuest}
        onFormChange={updateForm}
        onSubmit={handleFormSubmit}
        onBack={handleBack}
        onNext={handleNext}
        onViewMode={() => changeMode("view")}
        onSubmitForm={submitForm}
      />
    );
  };

  return (
    <section
      ref={cardRef}
      className="w-full max-w-4xl mx-auto min-h-[100dvh] px-4 py-6 font-['Outfit'] sm:px-6 sm:py-8 lg:px-8 lg:py-10"
    >
      <div className="rsvp-card-stage">
        <div
          className={`rsvp-card-face flex min-h-[calc(100dvh-3rem)] flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white/70 shadow-[0_8px_24px_rgba(0,0,0,0.2)] backdrop-blur-sm sm:min-h-[calc(100dvh-4rem)] md:p-8 lg:min-h-[calc(100dvh-5rem)] ${isModeTransitioning ? "rsvp-card-face--hidden pointer-events-none" : ""}`}
          style={{
            backgroundImage: "url('/shared/wedding/paper-texture2.jpg')",
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundBlendMode: 'overlay',
            backgroundColor: 'rgba(218, 238, 243, 0.94)'
          }}
        >
            {inviteErrorContent ?? renderModeContent()}
        </div>
      </div>
    </section>
  );
};

export default RSVPForm;
