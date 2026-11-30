import { useEffect, useState, type RefObject } from "react";

export type ActiveSection = "home" | "work";

// Element ids. dark: the last section that continues the hero's background (the introduction on /new).
type Sections = { home: string; work: string; dark?: string };

// Dock scroll-spy. `active` is the section crossing the viewport's middle line (kept while neither does), or "work"
// whenever workFrom(scrollY) says the page is past the start of the portfolio (/new: the folder rising, above #work)
// (docs/designs/2026-12-01-portfolio-cursor-dock-hover-satellite-reveal.md §4);
// `underDock` is true while the hero (or the `dark` section after it) still reaches under the dock's lower edge
// (the dock scales with the window and may travel; its real rect is compared).
export default function useActiveSection(
  ids: Sections,
  dock: RefObject<HTMLElement | null>,
  workFrom?: (scrollY: number) => boolean,
) {
  const [active, setActive] = useState<ActiveSection>("home");
  const [underDock, setUnderDock] = useState(true);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const home = document.getElementById(ids.home)?.getBoundingClientRect();
      const work = document.getElementById(ids.work)?.getBoundingClientRect();
      const mid = window.innerHeight / 2;
      if (workFrom?.(window.scrollY)) setActive("work");
      else if (work && work.top <= mid && work.bottom > mid) setActive("work");
      else if (home && home.bottom > mid) setActive("home");
      const dark = (ids.dark && document.getElementById(ids.dark)?.getBoundingClientRect()) || home;
      setUnderDock(!!dark && dark.bottom > (dock.current?.getBoundingClientRect().bottom ?? 0));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [ids.home, ids.work, ids.dark, dock, workFrom]);

  return { active, underDock };
}
