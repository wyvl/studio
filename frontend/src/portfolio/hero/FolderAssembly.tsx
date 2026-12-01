import { useId, type CSSProperties } from "react";
import { motion, useTransform } from "motion/react";
import FolderCard from "./FolderCard";
import { goToCaseStudy } from "../utils/goToCaseStudy";
import { cardBox } from "../utils/choreographyMath";
import type { PortfolioSequence } from "../hooks/usePortfolioSequence";
import { CLOUD, FOLDER, FOLDER_CARDS, FOLDER_OPEN, type FolderCard as FolderCardData } from "../data/folder";
import { folderOpenAt } from "../utils/choreographyMath";
import { FOLDER_CARD_LABEL } from "../data/cursor";

type FolderAssemblyProps = { layer: "cards" | "cloud"; assembly: PortfolioSequence["assembly"]; spill: PortfolioSequence["spill"] };

// A piece's unrotated box, centred at (dx, dy) from the anchor (the word centre C), in Figma px. The cards use
// cardBox() (choreographyMath), which is the same box with a web card's height from its screenshot.
const place = (p: { w: number; h: number; dx: number; dy: number }) =>
  ({ left: p.dx - p.w / 2, top: p.dy - p.h / 2, width: p.w, height: p.h }) as const;

// The folder of project cards that rises behind "PORTFOLIO" (Figma `scrolling into portfolio 5` › Group 2).
// Rendered twice — the cards (L3) behind the word and the frosted cloud (L5) in front of it — from the same
// transform, so the two halves move as one object with the word between them. Figma px inside, scaled by k.
export default function FolderAssembly({ layer, assembly, spill }: FolderAssemblyProps) {
  const id = useId();
  return (
    <motion.div
      aria-hidden={layer === "cards" || undefined}
      className={`pointer-events-none absolute top-0 left-0 select-none ${layer === "cards" ? "z-20" : "z-40"}`}
      style={{ transform: assembly.transform, transformOrigin: "0 0", opacity: assembly.opacity }}
    >
      {layer === "cards" ? <Cards id={id} spill={spill} /> : <Cloud id={id} open={spill.open} />}
    </motion.div>
  );
}

function Cards({ id, spill }: { id: string; spill: PortfolioSequence["spill"] }) {
  const g = FOLDER.gradient;
  return (
    <>
      <svg
        aria-hidden
        className="absolute overflow-visible"
        style={place(FOLDER)}
        viewBox={`0 0 ${FOLDER.w} ${FOLDER.h}`}
      >
        <defs>
          <linearGradient id={`${id}-fg`} x1={g.x1} y1={g.y1} x2={g.x2} y2={g.y2} gradientUnits="userSpaceOnUse">
            <stop stopColor={g.from} />
            <stop offset={g.stop} stopColor={g.to} />
          </linearGradient>
          {/* Figma inner shadow 0 4 4 #000 @ 25% */}
          <filter id={`${id}-fi`} x="0" y="0" width={FOLDER.w} height={FOLDER.h + 4} filterUnits="userSpaceOnUse">
            <feColorMatrix in="SourceAlpha" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="a" />
            <feOffset dy="4" />
            <feGaussianBlur stdDeviation="2" />
            <feComposite in2="a" operator="arithmetic" k2="-1" k3="1" />
            <feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.25 0" />
            <feBlend in2="SourceGraphic" mode="normal" />
          </filter>
        </defs>
        <path d={FOLDER.path} fill={`url(#${id}-fg)`} filter={`url(#${id}-fi)`} />
      </svg>
      {/* back → front */}
      {[...FOLDER_CARDS].reverse().map((c) => (
        <SpillCard key={c.id} card={c} spill={spill} />
      ))}
    </>
  );
}

// A card's travelling copy: at rest in the folder up to K5 (sp = 0), then it lifts out and falls into its "I believe"
// slot, where it hides and its link takes over at the same pixels
// (docs/designs/2026-11-29-portfolio-folder-spill-belief-links-satellites.md). Reduced motion: it stays and fades.
// Until it lands it is also a pointer shortcut to its case study, lifting on hover (.folder-card).
// It stays out of the tab order and the accessibility tree: the landed links and the dock carry the names.
function SpillCard({ card: c, spill }: { card: FolderCardData; spill: PortfolioSequence["spill"] }) {
  const { frame, reduced, rspill } = spill;
  const f = () => (reduced.get() ? null : frame.get()?.[c.id]);
  const x = useTransform(() => f()?.x ?? 0);
  const y = useTransform(() => f()?.y ?? 0);
  const scale = useTransform(() => f()?.scale ?? 1);
  const rotate = useTransform(() => f()?.rotate ?? c.rotate);
  const landed = useTransform(() => (reduced.get() ? rspill.get() >= 1 : (frame.get()?.[c.id].t ?? 0) >= 1));
  const opacity = useTransform(() => (reduced.get() ? 1 - rspill.get() : landed.get() ? 0 : 1));
  const visibility = useTransform((): string => (landed.get() ? "hidden" : "visible"));
  // clickable in the folder and in flight; once it lands (hidden), its landed link is the target
  const pointerEvents = useTransform((): string => (landed.get() ? "none" : "auto"));
  // the hover lift is straight up the screen: the card's rotation undone in its local space
  const rad = (c.rotate * Math.PI) / 180;
  const lift = { "--lift-x": `${-FOLDER_LIFT * Math.sin(rad)}px`, "--lift-y": `${-FOLDER_LIFT * Math.cos(rad)}px` } as CSSProperties;
  return (
    <motion.a
      href={`#${c.project}`}
      tabIndex={-1}
      onClick={goToCaseStudy(c.project)}
      draggable={false}
      data-cursor-label={FOLDER_CARD_LABEL}
      className="folder-card absolute block cursor-pointer will-change-transform"
      style={{ ...cardBox(c), x, y, scale, rotate, opacity, visibility, pointerEvents }}
    >
      {/* the lift moves the picture, not the hit box, so the hover doesn't flicker at the card's bottom edge */}
      <div data-bob className="folder-card-lift absolute inset-0" style={lift}>
        <FolderCard card={c} />
      </div>
    </motion.a>
  );
}

// Figma px (assembly-local, scaled with the scene) a folder card rises on hover
const FOLDER_LIFT = 28;

// The glass front. Once the folder's centre reaches the middle of the viewport it tips open like a folder's front
// flap (FOLDER_OPEN, Figma frame 9): tipping toward the viewer about its bottom edge (rotateX), skewing and sliding
// along x, with an overshoot. One transform string, so the order is fixed: translate, perspective, tip, skew.
function Cloud({ id, open }: { id: string; open: PortfolioSequence["spill"]["open"] }) {
  const transform = useTransform(() => {
    const f = folderOpenAt(open.get());
    // negative rotateX: the top edge comes toward the viewer (tune the sign / angle visually)
    return `translate(${f.dx}px, ${f.dy}px) perspective(${FOLDER_OPEN.perspective}px) rotateX(${-f.rotateX}deg) skewX(${f.skewX}deg)`;
  });
  return (
    <motion.div aria-hidden className="absolute" style={{ ...place(CLOUD), transform, transformOrigin: "50% 100%" }}>
      <div
        className="absolute inset-0"
        style={{
          clipPath: `path("${CLOUD.path}")`,
          background: CLOUD.fill,
          backdropFilter: `blur(${CLOUD.backdropBlur}px)`,
          WebkitBackdropFilter: `blur(${CLOUD.backdropBlur}px)`,
        }}
      />
      {/* the glass rim, lit from the top left (Figma GLASS light angle −45°) */}
      <svg className="absolute inset-0 overflow-visible" viewBox={`0 0 ${CLOUD.w} ${CLOUD.h}`} width={CLOUD.w} height={CLOUD.h}>
        <defs>
          <linearGradient id={`${id}-rim`} x1="0" y1="0" x2={CLOUD.w} y2={CLOUD.h} gradientUnits="userSpaceOnUse">
            <stop stopColor={CLOUD.rim.from} />
            <stop offset="1" stopColor="rgb(255 255 255 / 0)" />
          </linearGradient>
        </defs>
        <path d={CLOUD.path} fill="none" stroke={`url(#${id}-rim)`} strokeWidth={CLOUD.rim.width} />
      </svg>
    </motion.div>
  );
}
