import { useSyncExternalStore } from "react";
import { STAGE_FIT } from "../data/hero";

const PHONE = `(max-width: ${STAGE_FIT.phoneMax}px)`;

function subscribe(callback: () => void): () => void {
  const query = window.matchMedia(PHONE);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

const isPhone = () => window.matchMedia(PHONE).matches;

// Phone width (≤ STAGE_FIT.phoneMax, site.css `phone:`), live.
export default function usePhone(): boolean {
  return useSyncExternalStore(subscribe, isPhone);
}
