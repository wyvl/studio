import { useCallback, useEffect, useRef, useState } from "react";
import type { GuestInput } from "./Questions";
import { clearInviteCode } from "../utils/inviteCode";
import {
  buildRsvpPayload,
  checkSlide,
  createGuest,
  EMPTY_ERRORS,
  getVisibleSlides,
  nextSelectedActivities,
  toFormState,
  type RSVPFormPayload,
  type RSVPFormState,
  type SlideId,
  type ValidationErrorKey,
  type ValidationErrors
} from "../utils/rsvpForm";
import { buildRsvpSummary } from "../utils/rsvpSummary";
import { ACTIVITY_OPTIONS } from "../data/rsvpActivities";
import useCardFlip from "../hooks/useCardFlip";
import useRsvpSlides from "../hooks/useRsvpSlides";
import useSuccessCountdown from "../hooks/useSuccessCountdown";
import useErrorScroll from "../hooks/useErrorScroll";
import useBeforeUnloadPrompt from "../hooks/useBeforeUnloadPrompt";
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

// The RSVP card: it flips between the initial, view and edit faces. Edit mode is a slide-by-slide form, validated
// per slide (utils/rsvpForm), and returns to view mode a few seconds after a successful submit.
const RSVPForm: React.FC<RSVPFormProps> = ({ onSubmit, prefillData, inviteErrorMessage }) => {
  const initialMode = prefillData?.isSubmitted ? "view" : "initial";
  const [form, setForm] = useState<RSVPFormState>(() => toFormState(prefillData));
  const [mode, setMode] = useState<FormMode>(initialMode);
  const [hasSubmittedRsvp, setHasSubmittedRsvp] = useState(Boolean(prefillData?.isSubmitted));
  const [errors, setErrors] = useState<ValidationErrors>(EMPTY_ERRORS);
  const [guestNameErrors, setGuestNameErrors] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState<SubmitMessage>(null);
  const [isDirty, setIsDirty] = useState(false);
  const cardRef = useRef<HTMLElement | null>(null);
  const { currentSlide, renderedSlide, slideTransitionClass, showSlide, resetSlides, showSuccess } = useRsvpSlides(form);
  const { errorRefs, scrollToWhenShown, cancelErrorScroll } = useErrorScroll(errors, guestNameErrors);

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
    cancelErrorScroll();
    resetSlides();
  }, [cancelErrorScroll, resetSlides]);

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

  const returnToView = useCallback(() => changeMode("view"), [changeMode]);
  const secondsUntilViewMode = useSuccessCountdown(
    mode === "edit" && currentSlide === "success",
    VIEW_MODE_REDIRECT_SECONDS,
    returnToView
  );
  useBeforeUnloadPrompt(isDirty && currentSlide !== "success");

  useEffect(() => {
    const nextMode = prefillData?.isSubmitted ? "view" : "initial";
    const nextForm = toFormState(prefillData);

    setForm(nextForm);
    setMode(nextMode);
    jumpToMode(nextMode);
    setHasSubmittedRsvp(Boolean(prefillData?.isSubmitted));
    setErrors(EMPTY_ERRORS);
    setGuestNameErrors([]);
    setSubmitMessage(null);
    setIsDirty(false);
    resetSlides();
  }, [jumpToMode, prefillData, resetSlides]);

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
      scrollToWhenShown(check.scrollTo);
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
          showSlide(slideId);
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

    showSlide(targetSlide);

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
        showSuccess();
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
  const { guestNameLabel, attendanceText, guestsText, travelDetails, afterWeddingDetails } = buildRsvpSummary(form);
  const isFirstSlide = currentSlideIndex <= 0;
  const isLastSlide = currentSlide === "notes";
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
