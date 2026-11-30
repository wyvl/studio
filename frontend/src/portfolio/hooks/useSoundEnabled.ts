import { useSyncExternalStore } from "react";
import { isSoundEnabled, subscribeSound } from "../utils/sound";

// The visitor's sound on/off preference (localStorage "portfolio-sound"; on by default), live.
export default function useSoundEnabled(): boolean {
  return useSyncExternalStore(subscribeSound, isSoundEnabled);
}
