import { useEffect } from "react";
import { isSoundUnlocked, setSoundVisible, unlockSound } from "../utils/sound";

// Unlocks audio on the visitor's first click, tap or key press (capture phase, so nothing can swallow it). Scrolling
// isn't a user activation, so a wheel- or swipe-only visitor hears nothing until they press something. On touch,
// pointerdown isn't a user activation either: the resume that counts is the one inside touchend / pointerup.
// The listeners stay for the page's life: unlockSound is a no-op while the context runs, and re-resumes it after
// iOS interrupts it (lock screen, call). Also suspends the context while the tab is hidden.
export default function useSoundUnlock() {
  useEffect(() => {
    const events = ["pointerdown", "pointerup", "keydown", "touchend"] as const;
    const onGesture = () => {
      if (!isSoundUnlocked()) unlockSound();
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
