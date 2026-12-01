import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { createPortal } from "react-dom";
import { MotionConfig, useReducedMotion } from "motion/react";
import BeliefCards from "./BeliefCards";
import Companion from "./Companion";
import HeroStage from "./HeroStage";
import IntroToPortfolio from "./IntroToPortfolio";
import PageLoader from "./PageLoader";
import UserCursor from "./UserCursor";
import ClickGlowLayer from "../components/ClickGlowLayer";
import Dock from "../components/Dock";
import SoundToggle from "../components/SoundToggle";
import useActiveSection from "../hooks/useActiveSection";
import useClickFeedback from "../hooks/useClickFeedback";
import useCompanionDrag from "../hooks/useCompanionDrag";
import { DOCK_WORK_FROM_PP } from "../data/dock";
import useHashScroll, { elementTop } from "../hooks/useHashScroll";
import useImagesReady from "../hooks/useImagesReady";
import { HERO_PRELOAD, PRELOAD_TIMEOUT_MS } from "../data/preload";
import type { HeroTheme } from "../hooks/useHeroTheme";
import useLightSpiritMood from "../hooks/useLightSpiritMood";
import usePortfolioSequence from "../hooks/usePortfolioSequence";
import useScrollChoreography from "../hooks/useScrollChoreography";
import useSoundUnlock from "../hooks/useSoundUnlock";
import { playSound } from "../utils/sound";
import { CREDIT_ID } from "../data/footer";
import { useYouCursorEnabled } from "../hooks/useYouCursor";
import type { PortfolioVariant } from "../../shared/site/routes";

// The "I believe" section (PortfolioPage): where the folder's cards land, and the slot their links are portalled into.
export type BeliefRefs = {
  section: RefObject<HTMLElement | null>;
  copy: RefObject<HTMLElement | null>;
  slot: RefObject<HTMLDivElement | null>;
};

type RedesignTopProps = { variant: PortfolioVariant; workId: string; theme: HeroTheme; belief: BeliefRefs };

const HERO_ID = "top";
const INTRO_ID = "intro";

// Safe-area insets as registered lengths (site.css @property), so the choreography can read them in px.
const SAFE_VARS = {
  "--safe-top": "env(safe-area-inset-top)",
  "--safe-right": "env(safe-area-inset-right)",
  "--safe-left": "env(safe-area-inset-left)",
} as CSSProperties;

// While /new is mounted: content may extend under the notch (the dock and the companion keep clear of it), and
// focused elements scroll clear of the bottom dock. Both are restored on unmount, so the resume pages are untouched.
function usePageChrome() {
  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
    const original = meta?.content;
    if (meta && original && !original.includes("viewport-fit")) meta.content = `${original}, viewport-fit=cover`;
    const html = document.documentElement;
    html.style.scrollPaddingBottom = "calc(120px + env(safe-area-inset-bottom))";
    return () => {
      if (meta && original !== undefined) meta.content = original;
      html.style.scrollPaddingBottom = "";
    };
  }, []);
}

// In night the whole of /new is dark: near-black overscroll and dark browser chrome (scrollbar). The global
// `only light` (site.css, site.html meta) is overridden inline and restored on day or unmount.
function useNightChrome(theme: HeroTheme) {
  useEffect(() => {
    if (theme !== "night") return;
    const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
    const original = meta?.content;
    const html = document.documentElement;
    document.body.style.backgroundColor = "#060821";
    html.style.colorScheme = "dark";
    if (meta) meta.content = "dark";
    return () => {
      document.body.style.backgroundColor = "";
      html.style.colorScheme = "";
      if (meta && original !== undefined) meta.content = original;
    };
  }, [theme]);
}

// Top of the redesigned portfolio (/ and /new): the liquid glass dock (in place of TopBar), the interactive hero pinned
// over a scroll runway, the introduction and its scroll into the portfolio, the light spirit's companion layer and
// the YOU cursor (docs/designs/2026-11-26-portfolio-scroll-companion.md,
// docs/designs/2026-11-27-intro-to-portfolio-scroll-transition.md).
export default function RedesignTop({ variant, workId, theme, belief }: RedesignTopProps) {
  const spirit = useLightSpiritMood();
  const reduced = useReducedMotion() ?? false;
  const youCursor = useYouCursorEnabled();
  const dockRef = useRef<HTMLElement>(null);
  const [refs] = useState(() => ({
    section: { current: null as HTMLElement | null },
    pinned: { current: null as HTMLDivElement | null },
    stage: { current: null as HTMLDivElement | null },
    dock: dockRef,
    host: { current: null as HTMLDivElement | null },
  }));
  const [seqRefs] = useState(() => ({
    runway: { current: null as HTMLElement | null },
    scene: { current: null as HTMLDivElement | null },
    headline: { current: null as HTMLHeadingElement | null },
    description: { current: null as HTMLParagraphElement | null },
    word: { current: null as HTMLSpanElement | null },
    belief: belief.section,
    beliefCopy: belief.copy,
  }));
  // the slot is PortfolioPage's: read it after mount (also when this lazy chunk was already cached)
  const [slot, setSlot] = useState<HTMLDivElement | null>(null);
  useLayoutEffect(() => setSlot(belief.slot.current), [belief.slot]);
  // the intro → portfolio sequence first: it owns the companion while #intro is the active section
  const seq = usePortfolioSequence(seqRefs, reduced);
  // "Projects" is active from the folder rising onward; ppAt is a pure function of scroll and a stable function
  const { ppAt } = seq;
  const [workFrom] = useState(() => (sy: number) => ppAt(sy) >= DOCK_WORK_FROM_PP);
  const { active } = useActiveSection({ home: HERO_ID, work: workId, dark: INTRO_ID }, dockRef, workFrom);
  const glowRef = useRef<HTMLDivElement>(null);
  useClickFeedback(glowRef, reduced, youCursor);
  const motionValues = useScrollChoreography(refs, reduced, seq);
  // a tap on the companion plays its next reaction (docs/designs/2026-12-02-portfolio-orbit-name-label-companion-taps.md §2c)
  const { tap } = spirit;
  const onCompanionTap = useCallback(() => {
    if (tap()) playSound("spiritTap");
  }, [tap]);
  const drag = useCompanionDrag(spirit, reduced, motionValues.overlay.visibility, onCompanionTap);
  usePageChrome();
  useSoundUnlock();
  useNightChrome(theme);
  // the page renders underneath (so layout and scroll restore are settled), covered until its images are decoded
  const imagesReady = useImagesReady(HERO_PRELOAD, PRELOAD_TIMEOUT_MS);
  // deep links: /#portfolio (and /design#portfolio) → the open folder, as the dock's Projects does; #credit → the
  // footer's credits (OrbitGame)
  useHashScroll({ portfolio: seq.folderScrollY, credit: () => elementTop(CREDIT_ID) }, imagesReady);

  return (
    <MotionConfig reducedMotion="user">
      <div ref={refs.host} className="overflow-x-clip" style={SAFE_VARS}>
        {/* the page below the intro follows the theme too (#060821 in night, white in day), so the dock ink does */}
        <Dock
          ref={dockRef}
          variant={variant}
          theme={theme}
          active={active}
          onEngage={spirit.engage}
          y={motionValues.dockY}
          opacity={motionValues.dockOpacity}
          scrollTo={{ work: seq.folderScrollY }}
        />
        <HeroStage
          id={HERO_ID}
          variant={variant}
          theme={theme}
          spirit={spirit}
          sectionRef={refs.section}
          pinnedRef={refs.pinned}
          stageRef={refs.stage}
          scaleHost={refs.host}
          spiritScroll={motionValues.spiritScroll}
          hintOpacity={motionValues.hintOpacity}
        />
        <IntroToPortfolio theme={theme} ready={motionValues.introReady} reduced={reduced} refs={seqRefs} seq={seq} />
        <PageLoader theme={theme} done={imagesReady} />
        {youCursor && <ClickGlowLayer ref={glowRef} theme={theme} />}
        <Companion spirit={spirit} overlay={motionValues.overlay} drag={drag} />
        <SoundToggle theme={theme} docked={motionValues.docked} />
        {youCursor && <UserCursor reduced={reduced} />}
        {slot && createPortal(<BeliefCards slots={seq.slots} spill={seq.spill} />, slot)}
      </div>
    </MotionConfig>
  );
}
