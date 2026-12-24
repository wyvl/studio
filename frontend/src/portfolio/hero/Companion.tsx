import type { Ref } from "react";

// The light spirit's companion layer (Figma `0 1`), fixed over the page. useOrbOverlay mounts the orb-companion
// package's orb into it, so it keeps this layer's place in the stacking order: above the click glows (z-40, earlier in
// the DOM), below the dock and the sound toggle (z-50) and the YOU cursor (z-60). The orb is shown from the handoff
// (p = 0.5) on, so it stays on screen after the hero unpins. Its pointer arrow (Figma `navigation 1`) was removed
// (owner, 2026-11-30). The layer is click-through; only the orb itself takes the pointer (hold & drag, tap).
export default function Companion({ ref }: { ref: Ref<HTMLDivElement> }) {
  return <div ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-40" />;
}
