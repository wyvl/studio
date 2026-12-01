import { useEffect, useRef, useState } from "react";

// After a successful submit the RSVP shows "back to your RSVP in N s" and then calls onDone. While inactive the
// countdown is held at its start, so every success starts from startSeconds. onDone must keep its identity between
// renders (useCallback): a new one restarts the current second.
export default function useSuccessCountdown(active: boolean, startSeconds: number, onDone: () => void) {
  const [seconds, setSeconds] = useState(startSeconds);
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    if (!active) {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }

      if (seconds !== startSeconds) {
        setSeconds(startSeconds);
      }

      return;
    }

    if (seconds <= 0) {
      onDone();
      return;
    }

    timeoutRef.current = window.setTimeout(() => {
      setSeconds((previousSeconds) => previousSeconds - 1);
      timeoutRef.current = null;
    }, 1000);

    return () => {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    };
  }, [active, onDone, seconds, startSeconds]);

  return seconds;
}
