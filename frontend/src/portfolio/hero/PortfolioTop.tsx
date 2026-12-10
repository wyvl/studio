import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type RefObject } from "react";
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
import { DOCK_WORK_FROM_PP } from "../data/dock";
import useHashScroll, { elementTop } from "../hooks/useHashScroll";
import useHeroAutoScroll from "../hooks/useHeroAutoScroll";
import useHeroSettled from "../hooks/useHeroSettled";
import usePhone from "../hooks/usePhone";
import useImagesReady from "../hooks/useImagesReady";
import { HERO_PRELOAD, PRELOAD_TIMEOUT_MS } from "../data/preload";
import type { HeroTheme } from "../hooks/useHeroTheme";
import useLightSpiritMood from "../hooks/useLightSpiritMood";
import useOrbOverlay from "../hooks/useOrbOverlay";
import usePortfolioSequence from "../hooks/usePortfolioSequence";
import useScrollChoreography from "../hooks/useScrollChoreography";
import useSoundUnlock from "../hooks/useSoundUnlock";
import { CREDIT_ID } from "../data/footer";
import { useYouCursorEnabled } from "../hooks/useYouCursor";
import type { PortfolioVariant } from "../../shared/site/routes";

// The "I believe" section (PortfolioPage): where the folder's cards land, and the slot their links are portalled into.
export type BeliefRefs = {
  section: RefObject<HTMLElement | null>;
  copy: RefObject<HTMLElement | null>;
  slot: RefObject<HTMLDivElement | null>;
};

type PortfolioTopProps = { variant: PortfolioVariant; workId: string; theme: HeroTheme; belief: BeliefRefs };

const HERO_ID = "top";
const INTRO_ID = "intro";

// Safe-area insets as registered lengths (site.css @property), so the choreography can read them in px.
const SAFE_VARS = {
  "--safe-top": "env(safe-area-inset-top)",
  "--safe-right": "env(safe-area-inset-right)",
  "--safe-left": "env(safe-area-inset-left)",
} as CSSProperties;

// While the portfolio is mounted: content may extend under the notch (the dock and the companion keep clear of it), and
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

// In night the whole portfolio is dark: near-black overscroll and dark browser chrome (scrollbar). The global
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

// Top of the portfolio (/ and /design): the liquid glass dock, the interactive hero pinned
// over a scroll runway, the introduction and its scroll into the portfolio, the light spirit's companion layer and
// the YOU cursor (docs/designs/2026-11-26-portfolio-scroll-companion.md,
// docs/designs/2026-11-27-intro-to-portfolio-scroll-transition.md).
export default function PortfolioTop({ variant, workId, theme, belief }: PortfolioTopProps) {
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
  // the companion: the orb-companion package's orb, placed by the choreography; it plays its own reactions on a tap
  // (docs/designs/2026-12-07-portfolio-companion-orb-companion-package.md)
  const companionRef = useRef<HTMLDivElement>(null);
  const orb = useOrbOverlay(companionRef, motionValues.overlay, motionValues.dockOpacity);
  // the dock's engage squints both: the hero spirit and the companion have their own moods
  const { engage } = spirit;
  const { smile } = orb;
  const onEngage = useCallback(() => {
    engage();
    smile();
  }, [engage, smile]);
  usePageChrome();
  useSoundUnlock();
  useNightChrome(theme);
  // the page renders underneath (so layout and scroll restore are settled), covered until its images are decoded
  const imagesReady = useImagesReady(HERO_PRELOAD, PRELOAD_TIMEOUT_MS);
  // deep links: /#portfolio (and /design#portfolio) → the open folder, as the dock's Projects does; #credit → the
  // footer's credits (OrbitGame)
  useHashScroll({ portfolio: seq.folderScrollY, credit: () => elementTop(CREDIT_ID) }, imagesReady);
  // above phone width, once the loader has gone: a downward wheel/key at the top plays the hero to the typing trigger,
  // and one at the open folder plays the cards falling into "I believe" (docs/designs/2026-12-02-portfolio-hero-auto-scroll.md)
  const settled = useHeroSettled();
  const phone = usePhone();
  const { folderScrollY, spillRange } = seq;
  useHeroAutoScroll(
    { section: refs.section, headline: seqRefs.headline },
    { enabled: settled && !phone, reduced, ppAt, spillRange },
  );
  // "Skip intro" (keyboard users, shown on focus): the open folder, as /#portfolio and the dock's Projects do
  const onSkipIntro = useCallback((e: MouseEvent<HTMLAnchorElement>) => {
    const top = folderScrollY();
    if (top == null) return;
    e.preventDefault();
    e.currentTarget.blur();   // it's done its job: hide it again (the next Tab continues from here)
    window.scrollTo({ top });
  }, [folderScrollY]);

  return (
    <MotionConfig reducedMotion="user">
      <div ref={refs.host} className="overflow-x-clip" style={SAFE_VARS}>
        <a
          href="#portfolio"
          onClick={onSkipIntro}
          className="sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:top-4 focus-visible:left-4 focus-visible:z-100 focus-visible:rounded-full focus-visible:bg-white focus-visible:px-4 focus-visible:py-2 focus-visible:text-[15px] focus-visible:text-[#060821] focus-visible:shadow-lg"
        >
          Skip intro
        </a>
        {/* the page below the intro follows the theme too (#060821 in night, white in day), so the dock ink does */}
        <Dock
          ref={dockRef}
          variant={variant}
          theme={theme}
          active={active}
          onEngage={onEngage}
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
        <Companion ref={companionRef} />
        <SoundToggle theme={theme} docked={motionValues.docked} />
        {youCursor && <UserCursor reduced={reduced} />}
        {slot && createPortal(<BeliefCards slots={seq.slots} spill={seq.spill} />, slot)}
      </div>
    </MotionConfig>
  );
}
