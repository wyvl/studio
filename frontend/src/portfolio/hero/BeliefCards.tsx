import { useRef } from "react";
import { motion, useMotionValueEvent, useTransform } from "motion/react";
import FolderCard from "./FolderCard";
import { goToCaseStudy } from "../utils/goToCaseStudy";
import { cardBox } from "../utils/choreographyMath";
import type { BeliefSlots, PortfolioSequence } from "../hooks/usePortfolioSequence";
import { FOLDER_CARDS, type FolderCard as FolderCardData } from "../data/folder";
import { PROJECTS } from "../data/projects";
import { FOLDER_CARD_LABEL } from "../data/cursor";
import type { BeliefSlot } from "../utils/choreographyMath";

type BeliefCardsProps = { slots: BeliefSlots | null; spill: PortfolioSequence["spill"] };

// DOM and reading order follows the page: the case studies' order, not the folder's
const ORDER = PROJECTS.flatMap((p) => FOLDER_CARDS.filter((c) => c.project === p.id));

// The folder cards once they have landed in "I believe": real links to their case studies, portalled into #belief by
// RedesignTop (docs/designs/2026-11-29-portfolio-folder-spill-belief-links-satellites.md). Each is drawn exactly where
// its travelling copy (FolderAssembly) ends, and is hidden — so not focusable, clickable or announced — until then.
export default function BeliefCards({ slots, spill }: BeliefCardsProps) {
  if (!slots) return null;
  return (
    <>
      {ORDER.map((c) => (
        <BeliefLink key={c.id} card={c} slot={slots[c.id]} spill={spill} />
      ))}
    </>
  );
}

function BeliefLink({ card: c, slot, spill }: { card: FolderCardData; slot: BeliefSlot; spill: PortfolioSequence["spill"] }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const { frame, reduced, rspill } = spill;
  const landed = useTransform(() => (reduced.get() ? rspill.get() > 0 : (frame.get()?.[c.id].t ?? 0) >= 1));
  const opacity = useTransform(() => (reduced.get() ? rspill.get() : 1));
  const visibility = useTransform((): string => (landed.get() ? "visible" : "hidden"));
  // a link that hides while focused would strand the focus: drop it first
  useMotionValueEvent(visibility, "change", (v) => {
    if (v === "hidden" && document.activeElement === ref.current) ref.current?.blur();
  });

  const title = PROJECTS.find((p) => p.id === c.project)?.desc.title ?? c.project;
  const box = cardBox(c);
  const k = slot.w / box.width;

  return (
    <motion.a
      ref={ref}
      href={`#${c.project}`}
      aria-label={`${title} case study`}
      onClick={goToCaseStudy(c.project)}
      data-cursor-label={FOLDER_CARD_LABEL}
      className="belief-card pointer-events-auto absolute block cursor-pointer outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
      style={{
        left: slot.x - slot.w / 2,
        top: slot.y - slot.h / 2,
        width: slot.w,
        height: slot.h,
        rotate: slot.rotate,
        opacity,
        visibility,
      }}
    >
      {/* the card at its Figma size, scaled: Screenshot's chrome has px floors, so laying it out at the landed size
          would render differently from the travelling copy */}
      <div aria-hidden data-bob className="absolute top-0 left-0 origin-top-left" style={{ width: box.width, height: box.height, scale: k }}>
        <FolderCard card={c} />
      </div>
    </motion.a>
  );
}
