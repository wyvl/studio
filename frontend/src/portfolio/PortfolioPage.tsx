import { lazy, Suspense, useRef, useState } from "react";
import GradientBlob from "../shared/site/components/GradientBlob";
import PageLoader from "./hero/PageLoader";
import Text from "../shared/site/components/Text";
import type { CSSVars } from "../shared/site/components/reveal";
import ProjectSection from "./components/ProjectSection";
import TopBar from "./components/TopBar";
import useDesk from "./hooks/useDesk";
import { cx } from "../shared/site/components/cx";
import useDocumentMeta from "../shared/site/hooks/useDocumentMeta";
import useFitScale from "./hooks/useFitScale";
import useHeroTheme from "./hooks/useHeroTheme";
import useReveal from "./hooks/useReveal";
import { CANVAS_HEIGHT, PROJECTS } from "./data/projects";
import { REDESIGN_TOP_RESERVE } from "./data/scroll";
import { RESUME_PATH, type PortfolioVariant } from "../shared/site/routes";

type PortfolioPageProps = { variant: PortfolioVariant; redesign?: boolean };   // redesign: /, /design and /new

// Only /new loads the hero (and the motion library), so the other portfolio routes stay as they were.
const RedesignTop = lazy(() => import("./hero/RedesignTop"));
// the redesigned footer: the orbit game (docs/designs/2026-12-01-portfolio-folder-open-sound-character-orbit-game.md)
const OrbitGame = lazy(() => import("./components/OrbitGame/OrbitGame"));
const GAME_RESERVE = 300;   // px held while the game's chunk loads

const WORK_ID = "work";

const DESCRIPTION =
  "Portfolio of Vivian Lee — where design meets engineering. Design systems, visual editors and thoughtful digital experiences since 2014.";

export default function PortfolioPage({ variant, redesign = false }: PortfolioPageProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  useDocumentMeta("portfolio", variant, "Vivian Lee — Design + Engineering", DESCRIPTION);
  useFitScale();
  useReveal(rootRef);
  // /new follows the OS theme: in night the page below the intro is #060821 with the night ink tokens
  const theme = useHeroTheme();
  const night = redesign && theme === "night";
  // /new: the folder's cards land around the belief copy as links (RedesignTop portals them into the slot), and the
  // case studies get their desktop satellites (docs/designs/2026-11-29-portfolio-folder-spill-belief-links-satellites.md)
  const beliefRef = useRef<HTMLElement>(null);
  const beliefCopyRef = useRef<HTMLDivElement>(null);
  const beliefSlotRef = useRef<HTMLDivElement>(null);
  const [belief] = useState(() => ({ section: beliefRef, copy: beliefCopyRef, slot: beliefSlotRef }));
  const desk = useDesk();

  return (
    <div
      ref={rootRef}
      className={cx(
        night ? "bg-hero-night-from" : "bg-white",
        redesign && "transition-colors duration-600 motion-reduce:transition-none",
        "font-sans text-[17px] leading-[22px] tracking-[0.02em] text-ink-soft antialiased max-desk:text-[13.5px] max-desk:leading-[19px]",
      )}
    >
      {redesign ? (
        // reserves the hero runway + the introduction, so a Back-navigation scroll restore isn't clamped
        // the loader shows from the first paint: here while the hero's code loads, then RedesignTop's own
        // (same look) while its images load
        <Suspense
          fallback={
            <>
              <PageLoader theme={theme} />
              <div style={{ height: REDESIGN_TOP_RESERVE }} />
            </>
          }
        >
          <RedesignTop variant={variant} workId={WORK_ID} theme={theme} belief={belief} />
        </Suspense>
      ) : (
        <TopBar resumeHref={RESUME_PATH[variant]} />
      )}
      {/* scope for the night ink tokens (site.css [data-surface="night"]) */}
      <div className="overflow-x-clip" data-surface={night ? "night" : undefined}>
        <div
          className={
            redesign
              ? "relative mx-auto mt-[140px] max-w-[1180px] px-4 max-desk:mt-[80px]"
              : "relative mx-auto max-w-[1180px] px-4"
          }
        >
          {/* on /new the introduction (RedesignTop) replaces this header */}
          {!redesign && (
            <header
              data-reveal="hero"
              className="relative grid min-h-[680px] grid-cols-2 items-center gap-10 px-[6%] max-desk:mx-auto max-desk:min-h-auto max-desk:max-w-[600px] max-desk:grid-cols-1 max-desk:gap-[60px] max-desk:px-0 max-desk:pt-[150px] max-desk:pb-[70px]"
            >
              <GradientBlob
                kind="css"
                tone="hero"
                reveal={{ scope: "section" }}
                className="top-[100px] right-[6%] size-[520px] max-desk:top-[30px] max-desk:right-auto max-desk:-left-10 max-desk:size-[400px]"
              />
              <div data-reveal="item" className="rv relative z-1" style={{ "--d": "100ms" } as CSSVars}>
                <Text variant="hello">Hello, I’m</Text>
                <Text variant="heroName" className="mt-0.5 mb-[30px]">
                  <b>Vivian</b> Lee
                </Text>
                <Text variant="heroTagline" aria-hidden className="hidden max-desk:mt-7 max-desk:mb-3 max-desk:block">
                  DESIGN + ENGINEERING
                </Text>
                <Text variant="heroLede" className="max-w-[340px]">
                  Where design meets engineering crafting scalable design systems and thoughtful digital experiences since 2014.
                </Text>
              </div>
              <Text variant="heroTagline" reveal={{ scope: "section", delay: 450 }} className="relative z-1 max-desk:hidden">
                DESIGN<br />+ENGINEERING
              </Text>
            </header>
          )}

          {/* /new (owner, 2026-11-29, Figma frame 8): the copy sits on the left, left-aligned, with room on phones for the
              cards above and below it. / and /design are unchanged. */}
          <section
            ref={beliefRef}
            id="belief"
            className={
              redesign
                ? "relative flex min-h-[640px] items-center justify-start pr-[6%] pl-[12%] max-desk:mx-auto max-desk:min-h-[560px] max-desk:max-w-[600px] max-desk:justify-start max-desk:px-1"
                : "relative flex min-h-[640px] items-center justify-end pr-[18%] pl-[6%] max-desk:mx-auto max-desk:min-h-[460px] max-desk:max-w-[600px] max-desk:justify-start max-desk:px-1"
            }
          >
            <GradientBlob kind="css" tone="teal" reveal={{ scope: "self" }} className="top-[120px] left-[6%] size-[560px]" />
            <div ref={beliefCopyRef} className={redesign ? "relative z-1 text-left" : "relative z-1 text-right max-desk:text-left"}>
              <Text variant="beliefIntro" reveal={{ scope: "self" }} className="mb-1">I believe...</Text>
              <Text variant="belief" reveal={{ scope: "self", delay: 120 }}>
                Products without User centered <b>design</b> have no purpose.<br /> Products without <b>clear direction</b> have no destination.
              </Text>
              <Text variant="belief" reveal={{ scope: "self", delay: 120 }} className="mt-[22px]">
                With AI, building is easier than ever.<br /> Knowing <b>what to build</b> is what matters.
              </Text>
            </div>
            {redesign && <div ref={beliefSlotRef} className="pointer-events-none absolute inset-0 z-1" />}
          </section>
        </div>

        <main
          id={WORK_ID}
          className="relative mx-auto mt-[140px] w-[1287px] [zoom:var(--s,1)] max-desk:mt-0 max-desk:h-auto! max-desk:w-auto max-desk:max-w-[600px] max-desk:px-5 max-desk:[zoom:1]"
          style={{ height: CANVAS_HEIGHT }}
        >
          {PROJECTS.map((project, i) => (
            <ProjectSection key={project.id} project={project} first={i === 0} showSatellites={redesign && desk} />
          ))}
        </main>

        {redesign ? (
          <Suspense fallback={<div style={{ height: GAME_RESERVE }} />}>
            <OrbitGame theme={theme} />
          </Suspense>
        ) : (
          <Text variant="footer" className="px-4 pt-[120px] pb-[60px]">
            © Vivian Lee
          </Text>
        )}
      </div>
    </div>
  );
}
