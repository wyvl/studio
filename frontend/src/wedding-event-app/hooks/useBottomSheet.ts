import { useCallback, useEffect, useState } from "react";

// Slide-up sheet lifecycle: `isOpen` mounts it, `isVisible` (one frame later) runs the
// enter transition, and close() drops `isVisible` first so the 250ms exit plays before
// unmounting. Body scroll is locked while open.
export default function useBottomSheet() {
  const [isOpen, setIsOpen] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => {
    setIsVisible(false);
    setTimeout(() => setIsOpen(false), 250);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const frame = requestAnimationFrame(() => setIsVisible(true));
    return () => cancelAnimationFrame(frame);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  return { isOpen, isVisible, open, close };
}
