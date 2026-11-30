import { useLayoutEffect } from "react";

// Scale the 1287px Figma canvas down to fit narrower windows (phones get the stacked layout instead).
export default function useFitScale() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    const fit = () => {
      const w = window.innerWidth;
      root.style.setProperty("--s", String(w >= 1024 ? Math.min(1, (w - 32) / 1287) : 1));
    };
    fit();
    window.addEventListener("resize", fit);
    return () => {
      window.removeEventListener("resize", fit);
      root.style.removeProperty("--s");
    };
  }, []);
}
