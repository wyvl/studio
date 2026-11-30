import type { MouseEvent } from "react";
import type { ProjectId } from "../data/projects";

// A folder card's click (in the folder or landed in "I believe"), same as the dock: same-page section, smooth via the
// portfolio's scroll-behavior, no #hash; focus follows. Modified clicks fall through to the href.
export const goToCaseStudy = (project: ProjectId) => (e: MouseEvent<HTMLAnchorElement>) => {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const target = document.getElementById(project);
  if (!target) return;
  e.preventDefault();
  target.scrollIntoView();
  target.focus({ preventScroll: true });
};
