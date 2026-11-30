import { useMotionValue } from "motion/react";
import LightSpirit from "./LightSpirit";
import type { CompanionDrag } from "../hooks/useCompanionDrag";
import type { LightSpiritMood } from "../hooks/useLightSpiritMood";
import type { SpiritScroll } from "../hooks/useScrollChoreography";

type CompanionProps = { spirit: LightSpiritMood; overlay: SpiritScroll; drag: CompanionDrag };

// The light spirit's companion layer (Figma `0 1`), fixed over the page. The spirit is shown here from the handoff
// (p = 0.5) on, so it stays on screen after the hero unpins. Its pointer arrow (Figma `navigation 1`) was removed
// (owner, 2026-11-30). Below the dock (z-50), like Figma's `scrolling state`, and below the YOU cursor (z-60).
// The spirit itself can be held and dragged (useCompanionDrag); the layer stays click-through around it.
export default function Companion({ spirit, overlay, drag }: CompanionProps) {
  const still = useMotionValue(0);
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-40">
      <LightSpirit nx={still} ny={still} spirit={spirit} scroll={overlay} placement="overlay" drag={drag} />
    </div>
  );
}
