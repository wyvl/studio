import { useSyncExternalStore } from "react";
import { isHeroSettled, onHeroSettled } from "../utils/heroSettled";

// True once the first-screen loader has gone (utils/heroSettled.ts); re-renders the caller at that moment.
export default function useHeroSettled(): boolean {
  return useSyncExternalStore(onHeroSettled, isHeroSettled);
}
