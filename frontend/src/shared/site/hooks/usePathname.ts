import { useSyncExternalStore } from "react";
import { currentPath, subscribe } from "../navigation";

// Current normalized pathname; re-renders on navigate() and browser Back/Forward.
export default function usePathname(): string {
  return useSyncExternalStore(subscribe, currentPath);
}
