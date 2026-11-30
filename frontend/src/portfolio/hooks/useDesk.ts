import { useSyncExternalStore } from "react";
import { SATELLITE_MIN_VW } from "../data/satellites";

const DESK = `(min-width: ${SATELLITE_MIN_VW}px)`;

function subscribe(callback: () => void): () => void {
  const query = window.matchMedia(DESK);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

const getDesk = () => window.matchMedia(DESK).matches;

// ≥ 1024px (--breakpoint-desk), live. Synchronous on the first render (no SSR), so desktop-only content is never
// mounted on phones — not merely hidden (docs/designs/2026-11-29-portfolio-folder-spill-belief-links-satellites.md).
export default function useDesk(): boolean {
  return useSyncExternalStore(subscribe, getDesk);
}
