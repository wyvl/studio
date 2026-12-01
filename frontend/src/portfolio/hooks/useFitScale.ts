import { useLayoutEffect } from "react";

// Scale the 1287px Figma canvas down to fit narrower windows (phones get the stacked layout instead).
export default function useFitScale() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    // Below 1024px the canvas isn't zoomed (`var(--s, 1)`), so --s is left unset there: writing a custom property
    // on <html> restyles the whole page, which was a needless start-up cost on phones.
    let last: string | null = null;
    const fit = () => {
      const w = window.innerWidth;
      const s = w >= 1024 ? String(Math.min(1, (w - 32) / 1287)) : null;
      if (s === last) return;
      last = s;
      if (s === null) root.style.removeProperty("--s");
      else root.style.setProperty("--s", s);
    };
    fit();
    window.addEventListener("resize", fit);
    return () => {
      window.removeEventListener("resize", fit);
      root.style.removeProperty("--s");
    };
  }, []);
}
