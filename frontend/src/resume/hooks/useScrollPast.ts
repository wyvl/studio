import { useEffect, useState } from "react";

// True once the window has scrolled more than `px`; re-renders only when that flips.
export default function useScrollPast(px: number): boolean {
  const [past, setPast] = useState(() => window.scrollY > px);
  useEffect(() => {
    const update = () => setPast(window.scrollY > px);
    window.addEventListener("scroll", update, { passive: true });
    update();
    return () => window.removeEventListener("scroll", update);
  }, [px]);
  return past;
}
