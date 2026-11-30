import { useLayoutEffect, type RefObject } from "react";

const PAGE_W = 794;

// Narrow screens between the phone layout and a full A4 sheet: shrink the sheets to fit the width,
// so the page never overflows sideways and the Print button stays in the corner.
export default function useResumeZoom(rootRef: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const sheets = () => root.querySelectorAll<HTMLElement>("[data-sheet]");
    const fit = () => {
      const w = document.documentElement.clientWidth;
      // phones (<=760px) use the single-column layout instead
      const z = w > 760 && w < PAGE_W ? w / PAGE_W : 1;
      sheets().forEach((p) => {
        p.style.zoom = z < 1 ? String(z) : "";
      });
    };
    window.addEventListener("resize", fit);
    window.addEventListener("orientationchange", fit);
    fit();
    return () => {
      window.removeEventListener("resize", fit);
      window.removeEventListener("orientationchange", fit);
    };
  }, [rootRef]);
}
