import { useCallback, useEffect, useRef, useState } from "react";
import { getVisibleSlides, SLIDE_ORDER, type RSVPFormState, type SlideId } from "../utils/rsvpForm";

const SLIDE_FADE_MS = 180;

// Which RSVP slide is current, and the fade-and-slide between slides: currentSlide changes at once, renderedSlide
// follows once the old slide has faded out. If an answer hides the current slide (e.g. "not attending"), it falls
// back to the last slide still visible.
export default function useRsvpSlides(form: RSVPFormState) {
  const [currentSlide, setCurrentSlide] = useState<SlideId>("attendance");
  const [renderedSlide, setRenderedSlide] = useState<SlideId>("attendance");
  const [slideDirection, setSlideDirection] = useState<"forward" | "backward">("forward");
  const [isSlideVisible, setIsSlideVisible] = useState(true);
  const transitionTimeoutRef = useRef<number | null>(null);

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
    }, SLIDE_FADE_MS);
  }, [currentSlide, renderedSlide]);

  useEffect(() => () => {
    if (transitionTimeoutRef.current !== null) {
      window.clearTimeout(transitionTimeoutRef.current);
    }
  }, []);

  // Move to a slide, sliding forward or backward by its place in the form.
  const showSlide = (target: SlideId) => {
    setSlideDirection(SLIDE_ORDER.indexOf(target) < SLIDE_ORDER.indexOf(currentSlide) ? "backward" : "forward");
    setCurrentSlide(target);
  };

  // Back to the first slide, with no transition. Stable, so callers can depend on it.
  const resetSlides = useCallback(() => {
    setCurrentSlide("attendance");
    setRenderedSlide("attendance");
    setIsSlideVisible(true);
    setSlideDirection("forward");
  }, []);

  const showSuccess = () => {
    setSlideDirection("forward");
    setCurrentSlide("success");
  };

  const slideTransitionClass = isSlideVisible
    ? "opacity-100 translate-x-0"
    : slideDirection === "forward"
      ? "opacity-0 translate-x-6"
      : "opacity-0 -translate-x-6";

  return { currentSlide, renderedSlide, slideTransitionClass, showSlide, resetSlides, showSuccess };
}
