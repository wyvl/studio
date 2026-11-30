import { useEffect } from "react";
import { isSoundUnlocked, setSoundVisible, unlockSound } from "../utils/sound";

// Unlocks audio on the visitor's first click, tap or key press (capture phase, so nothing can swallow it). Scrolling
// isn't a user activation, so a wheel-only visitor hears nothing until they press something. iOS needs the
// resume inside touchend. Also suspends the context while the tab is hidden.
export default function useSoundUnlock() {
  useEffect(() => {
    const events = ["pointerdown", "keydown", "touchend"] as const;
    const onGesture = () => {
      unlockSound();
      if (isSoundUnlocked()) events.forEach((e) => window.removeEventListener(e, onGesture, true));
    };
    events.forEach((e) => window.addEventListener(e, onGesture, { capture: true, passive: true }));
    const onVisibility = () => setSoundVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      events.forEach((e) => window.removeEventListener(e, onGesture, true));
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);
}
