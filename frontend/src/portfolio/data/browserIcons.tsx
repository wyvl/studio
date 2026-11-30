import type { ReactElement } from "react";

// Browser-window toolbar icons (Screenshot.tsx), Feather/lucide stroke paths on a 24 × 24 grid. Data only.
export type BrowserIconName = "sidebar" | "arrowLeft" | "arrowRight" | "rotateCw" | "lock" | "link" | "downloadCircle" | "plus";

export const BROWSER_ICONS = {
  sidebar: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M9 3v18" />
    </>
  ),
  arrowLeft: <path d="M19 12H5M12 19l-7-7 7-7" />,
  arrowRight: <path d="M5 12h14M12 5l7 7-7 7" />,
  rotateCw: (
    <>
      <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
      <path d="M21 3v5h-5" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </>
  ),
  link: (
    <>
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </>
  ),
  downloadCircle: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v8M8.5 12.5 12 16l3.5-3.5" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
} as const satisfies Record<BrowserIconName, ReactElement>;
