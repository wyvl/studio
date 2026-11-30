import { useMotionValue } from "motion/react";
import LightSpirit from "./LightSpirit";
import type { LightSpiritMood } from "../hooks/useLightSpiritMood";
import type { SpiritScroll } from "../hooks/useScrollChoreography";

type CompanionProps = { spirit: LightSpiritMood; overlay: SpiritScroll };

// The light spirit's companion layer (Figma `0 1`), fixed over the page. The spirit is shown here from the handoff
// (p = 0.5) on, so it stays on screen after the hero unpins. Its pointer arrow (Figma `navigation 1`) was removed
// (owner, 2026-11-30). Below the dock (z-50), like Figma's `scrolling state`, and below the YOU cursor (z-60).
export default function Companion({ spirit, overlay }: CompanionProps) {
  const still = useMotionValue(0);
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-40">
      <LightSpirit nx={still} ny={still} spirit={spirit} scroll={overlay} placement="overlay" />
    </div>
  );
}
