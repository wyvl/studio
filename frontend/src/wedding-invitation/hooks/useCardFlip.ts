import { useCallback, useEffect, useRef, useState } from "react";

const CARD_FLIP_DURATION_MS = 460;
const CARD_FLIP_SWAP_DELAY_MS = CARD_FLIP_DURATION_MS / 2;

// Flips a card between faces: when `face` changes, `isFlipping` turns on, the rendered
// face swaps halfway through the flip, and `isFlipping` turns off when it ends.
// `jumpTo` shows a face immediately, cancelling any flip in progress.
export default function useCardFlip<T>(face: T, onFlipStart?: () => void) {
  const [renderedFace, setRenderedFace] = useState(face);
  const [isFlipping, setIsFlipping] = useState(false);
  const swapTimeoutRef = useRef<number | null>(null);
  const doneTimeoutRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (swapTimeoutRef.current !== null) {
      window.clearTimeout(swapTimeoutRef.current);
      swapTimeoutRef.current = null;
    }
    if (doneTimeoutRef.current !== null) {
      window.clearTimeout(doneTimeoutRef.current);
      doneTimeoutRef.current = null;
    }
  }, []);

  const jumpTo = useCallback((next: T) => {
    clearTimers();
    setRenderedFace(next);
    setIsFlipping(false);
  }, [clearTimers]);

  useEffect(() => {
    if (face === renderedFace) {
      return;
    }

    onFlipStart?.();
    clearTimers();
    setIsFlipping(true);

    swapTimeoutRef.current = window.setTimeout(() => {
      setRenderedFace(face);
      swapTimeoutRef.current = null;
    }, CARD_FLIP_SWAP_DELAY_MS);

    doneTimeoutRef.current = window.setTimeout(() => {
      setIsFlipping(false);
      doneTimeoutRef.current = null;
    }, CARD_FLIP_DURATION_MS);
  }, [face, renderedFace, onFlipStart, clearTimers]);

  useEffect(() => clearTimers, [clearTimers]);

  return { renderedFace, isFlipping, jumpTo };
}
