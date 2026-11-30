import { useSyncExternalStore } from "react";

export type HeroTheme = "night" | "day";

const DARK = "(prefers-color-scheme: dark)";

function subscribe(callback: () => void): () => void {
  const query = window.matchMedia(DARK);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

function getTheme(): HeroTheme {
  return window.matchMedia(DARK).matches ? "night" : "day";
}

// Hero + dock theme: follows the OS light/dark setting live. There is no toggle (Figma has none).
export default function useHeroTheme(): HeroTheme {
  return useSyncExternalStore(subscribe, getTheme);
}
