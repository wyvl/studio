import { useCallback, useEffect, useMemo, useRef } from "react";
import type { ValidationErrorKey, ValidationErrors } from "../utils/rsvpForm";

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

// Brings a validation error into view (and focuses it for screen readers) once it has rendered. Call
// scrollToWhenShown(key) when validation fails; attach errorRefs[key] to each error message.
export default function useErrorScroll(errors: ValidationErrors, guestNameErrors: string[]) {
  const pendingRef = useRef<ValidationErrorKey | null>(null);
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

  useEffect(() => {
    if (!pendingRef.current) {
      return;
    }

    const errorKey = pendingRef.current;
    // guest name errors show under each guest, not in the slide-level message
    const hasError = errorKey === "guestDetails"
      ? Boolean(errors.guestDetails) || guestNameErrors.some(Boolean)
      : Boolean(errors[errorKey]);

    if (hasError) {
      scrollToError(errorRefs[errorKey].current);
      pendingRef.current = null;
    }
  }, [errors, errorRefs, guestNameErrors]);

  const scrollToWhenShown = (key: ValidationErrorKey) => {
    pendingRef.current = key;
  };
  const cancelErrorScroll = useCallback(() => {
    pendingRef.current = null;
  }, []);

  return { errorRefs, scrollToWhenShown, cancelErrorScroll };
}
