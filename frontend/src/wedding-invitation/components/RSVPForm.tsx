import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { GuestInput } from "./Questions";
import { clearInviteCode } from "../utils/inviteCode";
import {
  buildRsvpPayload,
  checkSlide,
  createGuest,
  EMPTY_ERRORS,
  formatGuestNames,
  getActivityDetails,
  getVisibleSlides,
  isNotInterested,
  nextSelectedActivities,
  SLIDE_ORDER,
  toFormState,
  type RSVPFormPayload,
  type RSVPFormState,
  type SlideId,
  type ValidationErrorKey,
  type ValidationErrors
} from "../utils/rsvpForm";
import { ACTIVITY_OPTIONS } from "../data/rsvpActivities";
import useCardFlip from "../hooks/useCardFlip";
import RSVPInitialState from "./RSVPInitialState";
import RSVPViewState from "./RSVPViewState";
import RSVPEditState from "./RSVPEditState";
import RSVPInviteError from "./RSVPInviteError";

interface RSVPFormProps {
  onSubmit: (payload: RSVPFormPayload) => Promise<boolean>;
  prefillData?: RSVPFormPayload;
  inviteErrorMessage?: string | null;
}

type FormMode = "initial" | "view" | "edit";
type SubmitMessage = { type: "success" | "error"; text: string } | null;

const RSVP_DUE_DATE_LABEL = "the due date";
const VIEW_MODE_REDIRECT_SECONDS = 5;

const MODE_BUTTON_CLASS =
  "rounded-lg border border-stone-300 bg-white/80 px-4 py-2 text-sm text-stone-700 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-60";

const RSVPForm: React.FC<RSVPFormProps> = ({ onSubmit, prefillData, inviteErrorMessage }) => {
  const initialMode = prefillData?.isSubmitted ? "view" : "initial";
  const [form, setForm] = useState<RSVPFormState>(() => toFormState(prefillData));
  const [mode, setMode] = useState<FormMode>(initialMode);
  const [hasSubmittedRsvp, setHasSubmittedRsvp] = useState(Boolean(prefillData?.isSubmitted));
  const [errors, setErrors] = useState<ValidationErrors>(EMPTY_ERRORS);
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
  const successRedirectTimeoutRef = useRef<number | null>(null);
  const pendingErrorScrollRef = useRef<ValidationErrorKey | null>(null);
  const attendanceErrorRef = useRef<HTMLParagraphElement | null>(null);
  const emailErrorRef = useRef<HTMLParagraphElement | null>(null);
  const guestDetailsErrorRef = useRef<HTMLParagraphElement | null>(null);
  const afterWeddingErrorRef = useRef<HTMLParagraphElement | null>(null);
  const groupDinnerErrorRef = useRef<HTMLParagraphElement | null>(null);
  const selectedActivitiesErrorRef = useRef<HTMLParagraphElement | null>(null);
  const errorRefs = useMemo(() => ({
    attendance: attendanceErrorRef,
    email: emailErrorRef,
    guestDetails: guestDetailsErrorRef,
    afterWedding: afterWeddingErrorRef,
    groupDinner: groupDinnerErrorRef,
    selectedActivities: selectedActivitiesErrorRef
  }), []);

  const scrollCardToTop = useCallback(() => {
    cardRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }, []);

  // The card flips between the initial / view / edit faces.
  const { renderedFace: renderedMode, isFlipping: isModeTransitioning, jumpTo: jumpToMode } =
    useCardFlip<FormMode>(mode, scrollCardToTop);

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
      scrollToError(errorRefs[errorKey].current);
      pendingErrorScrollRef.current = null;
    }
  }, [errors, errorRefs, guestNameErrors]);

  useEffect(() => {
    const nextMode = prefillData?.isSubmitted ? "view" : "initial";
    const nextForm = toFormState(prefillData);

    if (successRedirectTimeoutRef.current !== null) {
      window.clearTimeout(successRedirectTimeoutRef.current);
      successRedirectTimeoutRef.current = null;
    }

    setForm(nextForm);
    setMode(nextMode);
    jumpToMode(nextMode);
    setHasSubmittedRsvp(Boolean(prefillData?.isSubmitted));
    setErrors(EMPTY_ERRORS);
    setGuestNameErrors([]);
    setSubmitMessage(null);
    setIsDirty(false);
    setSecondsUntilViewMode(VIEW_MODE_REDIRECT_SECONDS);
    setCurrentSlide("attendance");
    setRenderedSlide("attendance");
    setIsSlideVisible(true);
  }, [jumpToMode, prefillData]);

  useEffect(() => {
    return () => {
      if (transitionTimeoutRef.current !== null) {
        window.clearTimeout(transitionTimeoutRef.current);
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

    updateForm("selectedActivities", nextSelectedActivities(form.selectedActivities, selectedActivities));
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
    const check = checkSlide(slideId, form);
    if (check.scrollTo) {
      pendingErrorScrollRef.current = check.scrollTo;
    }
    if (Object.keys(check.errors).length > 0) {
      setErrors((prev) => ({ ...prev, ...check.errors }));
    }
    if (check.guestNameErrors) {
      setGuestNameErrors(check.guestNameErrors);
    }
    return check.valid;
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

    const payload = buildRsvpPayload({ ...form, attendanceStatus: form.attendanceStatus });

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
    notInterested: isNotInterested(form.selectedActivities)
  }
  const isFirstSlide = currentSlideIndex <= 0;
  const isLastSlide = currentSlide === "notes";
  const slideTransitionClass = isSlideVisible
    ? "opacity-100 translate-x-0"
    : slideDirection === "forward"
      ? "opacity-0 translate-x-6"
      : "opacity-0 -translate-x-6";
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
            {inviteErrorMessage ? <RSVPInviteError message={inviteErrorMessage} /> : renderModeContent()}
        </div>
      </div>
    </section>
  );
};

export default RSVPForm;
