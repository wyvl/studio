import { useRef } from "react";
import IconText from "../../shared/site/components/IconText";
import useDesk from "../hooks/useDesk";
import useHideOnScrollDown from "../hooks/useHideOnScrollDown";
import type { SitePath } from "../../shared/site/routes";

// Top bar: shows at the top of the page and whenever the visitor scrolls up.
// topbar-fade / topbar-hidden live in src/shared/site/site.css.
export default function TopBar({ resumeHref }: { resumeHref: SitePath }) {
  const ref = useRef<HTMLElement>(null);
  useHideOnScrollDown(ref);
  // desktop opens these in a new tab; phones and tablets stay in this tab
  const desk = useDesk();
  return (
    <nav
      ref={ref}
      aria-label="Links"
      className="topbar-fade topbar-hidden fixed inset-x-0 top-0 z-50 flex h-12 items-center justify-end gap-1 bg-transparent px-7 max-desk:h-9 max-desk:gap-8 max-desk:px-0.5"
    >
      <IconText variant="nav" icon="linkedin" isLink external={desk} href="https://www.linkedin.com/in/wyvl-vivian">LinkedIn</IconText>
      <IconText variant="nav" icon="resume" isLink external={desk} href={resumeHref}>Resume</IconText>
    </nav>
  );
}
