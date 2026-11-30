import { useEffect, type RefObject } from "react";

// Top bar: always shown at the top; hides while scrolling down, slides back in on any scroll up.
export default function useHideOnScrollDown(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const bar = ref.current;
    if (!bar) return;
    let lastY = window.scrollY;
    let ticking = false;
    let frame = 0;

    const update = () => {
      const y = window.scrollY;
      if (y <= 10) bar.classList.remove("is-hidden");
      else if (y > lastY + 4 && y > 80) bar.classList.add("is-hidden");
      else if (y < lastY - 4) bar.classList.remove("is-hidden");
      if (Math.abs(y - lastY) > 4 || y <= 10) lastY = y;
      ticking = false;
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        frame = requestAnimationFrame(update);
      }
    };
    // keyboard users: bring the bar back when tabbing to its links
    const onFocus = () => bar.classList.remove("is-hidden");

    window.addEventListener("scroll", onScroll, { passive: true });
    bar.addEventListener("focusin", onFocus);
    update();
    // first appearance on page load uses the same delayed ease-in-out
    let ready = requestAnimationFrame(() => {
      ready = requestAnimationFrame(() => bar.classList.add("is-ready"));
    });

    return () => {
      window.removeEventListener("scroll", onScroll);
      bar.removeEventListener("focusin", onFocus);
      cancelAnimationFrame(frame);
      cancelAnimationFrame(ready);
    };
  }, [ref]);
}
