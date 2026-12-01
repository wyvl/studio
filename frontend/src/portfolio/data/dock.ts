// Portfolio dock (Figma "dock" on the redesign page). Icons are the owner's SVGs in public/portfolio/icons/.
import { SEQ_K } from "./scroll";

export type DockIconSrc = `/portfolio/icons/${string}.svg`;

// cursorLabel: the YOU pill's text while hovering the item. orbit: the outline (SVG d, in the icon's 36×36 viewBox)
// a dot travels along on hover (docs/designs/2026-12-01-portfolio-cursor-dock-hover-satellite-reveal.md §1, §3).
type DockItemBase = { label: string; cursorLabel: string; icon: DockIconSrc; orbit: string };
export type DockItem =
  | (DockItemBase & { id: "home" | "work"; target: "top" | "work" })                  // in-page section
  | (DockItemBase & { id: "resume" })                                                 // RESUME_PATH[variant]
  | (DockItemBase & { id: "linkedin" | "github"; href: `https://${string}` });

export type DockItemId = DockItem["id"];

export const GITHUB_URL = "https://github.com/wyvl";
export const LINKEDIN_URL = "https://www.linkedin.com/in/wyvl-vivian";

// Each icon's main outline from its SVG, closed so the dot loops without a jump: logo.svg (the circle), portfolio.svg
// (the cloud), resume.svg (the page), linkedin.svg (the "n"), github.svg (the cat, closed across the bottom)
const HOME_ORBIT =
  "M33 18C33 26.2843 26.2843 33 18 33C9.71573 33 3 26.2843 3 18C3 9.71573 9.71573 3 18 3C26.2843 3 33 9.71573 33 18Z";
const RESUME_ORBIT =
  "M21 3H9C8.20435 3 7.44129 3.31607 6.87868 3.87868C6.31607 4.44129 6 5.20435 6 6V30C6 30.7956 6.31607 31.5587 6.87868 32.1213C7.44129 32.6839 8.20435 33 9 33H27C27.7956 33 28.5587 32.6839 29.1213 32.1213C29.6839 31.5587 30 30.7956 30 30V12L21 3Z";
const LINKEDIN_ORBIT =
  "M24 12C26.3869 12 28.6761 12.9482 30.364 14.636C32.0518 16.3239 33 18.6131 33 21V31.5H27V21C27 20.2044 26.6839 19.4413 26.1213 18.8787C25.5587 18.3161 24.7956 18 24 18C23.2044 18 22.4413 18.3161 21.8787 18.8787C21.3161 19.4413 21 20.2044 21 21V31.5H15V21C15 18.6131 15.9482 16.3239 17.636 14.636C19.3239 12.9482 21.6131 12 24 12Z";
const GITHUB_ORBIT =
  "M24 33V27.195C24.0563 26.4798 23.9596 25.7607 23.7165 25.0857C23.4734 24.4107 23.0894 23.7952 22.59 23.28C27.3 22.755 32.25 20.97 32.25 12.78C32.2496 10.6858 31.444 8.67183 30 7.15503C30.6838 5.32279 30.6354 3.29755 29.865 1.50003C29.865 1.50003 28.095 0.975029 24 3.72003C20.562 2.78826 16.938 2.78826 13.5 3.72003C9.405 0.975029 7.635 1.50003 7.635 1.50003C6.86456 3.29755 6.81622 5.32279 7.5 7.15503C6.04519 8.68308 5.23878 10.7152 5.25 12.825C5.25 20.955 10.2 22.74 14.91 23.325C14.4165 23.835 14.0359 24.4431 13.793 25.1099C13.55 25.7767 13.4502 26.4871 13.5 27.195V33Z";
const WORK_ORBIT =
  "M26.4156 19.5H24.5781C24.0325 17.6887 22.9051 16.045 21.324 14.7555C19.743 13.466 17.7716 12.5825 15.634 12.2053C13.4964 11.8282 11.2782 11.9726 9.23156 12.622C7.18488 13.2714 5.39175 14.3999 4.05593 15.8792C2.72012 17.3585 1.89518 19.1293 1.67485 20.9904C1.45452 22.8515 1.84764 24.7283 2.80953 26.4075C3.77142 28.0866 5.26353 29.5008 7.11629 30.4895C8.96905 31.4781 11.1082 32.0014 13.2906 32H26.4156C28.3495 32 30.2041 31.3415 31.5716 30.1694C32.939 28.9973 33.7073 27.4076 33.7073 25.75C33.7073 24.0924 32.939 22.5027 31.5716 21.3306C30.2041 20.1585 28.3495 19.5 26.4156 19.5Z";

export const DOCK_ITEMS = [
  { id: "home", label: "Home", cursorLabel: "Bring you home", icon: "/portfolio/icons/logo.svg", target: "top", orbit: HOME_ORBIT },
  { id: "work", label: "Projects", cursorLabel: "Go to Portfolio", icon: "/portfolio/icons/portfolio.svg", target: "work", orbit: WORK_ORBIT },
  { id: "resume", label: "Resume", cursorLabel: "Open resume", icon: "/portfolio/icons/resume.svg", orbit: RESUME_ORBIT },
  { id: "linkedin", label: "LinkedIn", cursorLabel: "Open LinkedIn", icon: "/portfolio/icons/linkedin.svg", href: LINKEDIN_URL, orbit: LINKEDIN_ORBIT },
  { id: "github", label: "GitHub", cursorLabel: "Open GitHub", icon: "/portfolio/icons/github.svg", href: GITHUB_URL, orbit: GITHUB_ORBIT },
] as const satisfies readonly DockItem[];

// Liquid glass (Figma Glass: refraction 100, depth 100, dispersion 100, frost 0), in Figma px of the 84px-high dock,
// scaled to the rendered height: corner radius, width of the bending rim, how far it bends at the very edge, and how
// much more (red) or less (blue) each colour bends than green. Chromium only (GlassRefraction.tsx).
export const DOCK_GLASS = { height: 84, radius: 38, edge: 30, refraction: 66, dispersion: 0.16 } as const;

// The liquid glow's travel (spec §2).
export const DOCK_SPRING = { type: "spring", stiffness: 350, damping: 28, mass: 0.8 } as const;
export const DOCK_STRETCH = { scaleX: [1, 1.35, 1], times: [0, 0.4, 1], duration: 0.45 } as const;

// Hover (§3): every item grows while a dot travels its outline; items that open a new tab (desktop) also pop partly
// out of the dock, tilted. The scale/pop/tilt values live in site.css (.dock-icon-motion); orbitS is the dot's lap
// time, dotR its radius in icon px (36 = the icon's size).
export const DOCK_HOVER = { orbitS: 1.6, dotR: 2.6 } as const;

// "Projects" is the active dock item from the folder rising (pp ≥ this) onward (§4). Tunable.
export const DOCK_WORK_FROM_PP = SEQ_K.k3;
