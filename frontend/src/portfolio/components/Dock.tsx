import { useEffect, useRef, type CSSProperties, type MouseEvent, type PointerEvent, type Ref } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform, type MotionValue } from "motion/react";
import SiteLink from "../../shared/site/components/SiteLink";
import { cx } from "../../shared/site/components/cx";
import type { ActiveSection } from "../hooks/useActiveSection";
import type { HeroTheme } from "../hooks/useHeroTheme";
import { DOCK_HOVER, DOCK_ITEMS, DOCK_SPRING, DOCK_STRETCH, type DockItem, type DockItemId } from "../data/dock";
import { CURSOR_LABEL_ATTR } from "../data/cursor";
import { RESUME_PATH, type PortfolioVariant } from "../../shared/site/routes";
import RefractionFilter from "./GlassRefraction";
import { useBendsBackdrop, useElementSize } from "../hooks/useGlassRefraction";
import useDesk from "../hooks/useDesk";
import { playSound } from "../utils/sound";

type DockProps = {
  ref?: Ref<HTMLElement>;
  variant: PortfolioVariant;
  theme: HeroTheme;          // follows the hero; "day" once the hero has scrolled out from under the dock
  active: ActiveSection;
  onEngage: () => void;      // the light spirit squints when a dock item is hovered, focused or clicked
  y?: MotionValue<number>;   // scroll choreography: travel from the top to the bottom of the viewport
  opacity?: MotionValue<number>;
  // where an in-page item scrolls to instead of its section's top (e.g. Projects → the assembled folder); null falls back
  scrollTo?: Partial<Record<DockItemId, () => number | null>>;
};

// Figma "dock": the Ellipse 3 glow lies UNDER the liquid glass (Rectangle 66), clipped to the dock's shape,
// and glides to the active item; the icons sit on top of the glass.
// Figma's Glass (refraction, depth, dispersion 100; frost 0) bends everything behind it near the rim: the glow,
// the orbit lines, the hero. Chromium does that for real (GlassRefraction.tsx). WebKit (every iPhone browser) and
// Gecko can't bend a backdrop, so there the glow's bend is drawn: warm glints on the top and bottom rim that travel
// with it, and a milky haze filling an end cap while it sits at that end. The light on the glass (specular rim,
// colour fringe) is drawn in every engine (site.css).
// Sizes are CSS variables on .dock (src/shared/site/site.css): 1/3 of the window width from 1024px up, in Figma
// proportions; a fixed compact dock below that.
export default function Dock({ ref, variant, theme, active, onEngage, y, opacity, scrollTo }: DockProps) {
  const glassRef = useRef<HTMLDivElement>(null);
  const desk = useDesk();
  const size = useElementSize(glassRef);
  const bends = useBendsBackdrop() && size !== null;
  const reduced = useReducedMotion() ?? false;
  const index = DOCK_ITEMS.findIndex((item) => item.id === active);
  const position = useMotionValue(index);   // slot index; fractional while gliding
  const stretch = useMotionValue(1);
  // How far the glow is into an end slot (1 = on the first / last slot), which lights that end cap.
  const last = DOCK_ITEMS.length - 1;
  const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
  const startCap = useTransform(position, (p) => clamp01(1 - p));
  const endCap = useTransform(position, (p) => clamp01(p - (last - 1)));
  // Centered on its icon, except at an end, where it leans into the cap (Figma: 8.5 left on the first slot).
  const left = useTransform(position, (p) => {
    const lean = clamp01(1 - p) - clamp01(p - (last - 1));
    return `calc(var(--dock-pad) + var(--dock-slot) * ${p} - var(--dock-glow-dx) * ${lean})`;
  });

  // glide to the new slot with a little horizontal stretch on the way
  useEffect(() => {
    if (position.get() === index) return;
    if (reduced) {
      position.set(index);
      return;
    }
    const glide = animate(position, index, DOCK_SPRING);
    const { scaleX, times, duration } = DOCK_STRETCH;
    const squash = animate(stretch, [...scaleX], { times: [...times], duration });
    return () => {
      glide.stop();
      squash.stop();
    };
  }, [index, reduced, position, stretch]);

  return (
    // -translate-x-1/2 is the separate `translate` property, so it composes with motion's transform (y)
    <motion.nav
      ref={ref}
      aria-label="Site"
      data-theme={theme}
      className="dock fixed top-(--dock-top) left-1/2 isolate z-50 -translate-x-1/2"
      style={{ y, opacity }}
    >
      {/* the glow and its rim light, clipped to the glass shape, beneath it */}
      <div aria-hidden className="pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-(--dock-r)">
        {!bends && (
          <>
            <motion.span className="dock-cap absolute inset-y-0 left-0 w-(--dock-cap-w)" style={{ opacity: startCap }} />
            <motion.span className="dock-cap dock-cap-end absolute inset-y-0 right-0 w-(--dock-cap-w)" style={{ opacity: endCap }} />
          </>
        )}
        <motion.span className="absolute inset-y-0 w-(--dock-glow-w)" style={{ left, scaleX: stretch }}>
          {!bends && (
            <>
              <span className="dock-glint absolute inset-x-[15%] -top-(--dock-glint-h) h-[calc(var(--dock-glint-h)*2)] rounded-[50%]" />
              <span className="dock-glint absolute inset-x-[15%] -bottom-(--dock-glint-h) h-[calc(var(--dock-glint-h)*2)] rounded-[50%]" />
            </>
          )}
          <span className="dock-glow absolute inset-x-0 top-(--dock-glow-top) h-(--dock-glow-h) rounded-[50%]" />
        </motion.span>
      </div>
      {bends && size && <RefractionFilter w={size.w} h={size.h} />}
      {/* the glass: clear like Figma's (frost 0), bending its backdrop where the engine can, 20% white, lit rim */}
      <div
        ref={glassRef}
        aria-hidden
        data-refract={bends ? "" : undefined}
        className="dock-glass pointer-events-none absolute inset-0 z-1 rounded-(--dock-r)"
      >
        <span className="dock-sheen absolute inset-0 rounded-[inherit]" />
      </div>
      <ul className="relative z-2 m-0 flex h-(--dock-h) list-none items-center p-0 px-(--dock-pad)">
        {DOCK_ITEMS.map((item) => (
          <li key={item.id} className="relative h-(--dock-slot-h) w-(--dock-slot)">
            <DockLink item={item} variant={variant} isActive={item.id === active} onEngage={onEngage} newTab={desk} reduced={reduced} scrollTo={scrollTo?.[item.id]} />
          </li>
        ))}
      </ul>
    </motion.nav>
  );
}

// newTab: desktop (≥ 1024px) opens resume, LinkedIn and GitHub in a new tab; phones and tablets stay in this tab.
type DockLinkProps = {
  item: DockItem;
  variant: PortfolioVariant;
  isActive: boolean;
  onEngage: () => void;
  newTab: boolean;
  reduced: boolean;
  scrollTo?: () => number | null;
};

// Hover kind follows what a click does (docs/designs/2026-12-01-portfolio-cursor-dock-hover-satellite-reveal.md §3):
// orbit = same-page section, pop = opens a new tab (desktop), grow = leaves this tab (phones/tablets). Every kind
// grows and shows the travelling dot; pop also rises out of the dock, tilted.
type HoverKind = "orbit" | "pop" | "grow";

function DockLink({ item, variant, isActive, onEngage, newTab, reduced, scrollTo }: DockLinkProps) {
  const orbitRef = useRef<SVGAnimateMotionElement>(null);
  const orbit = reduced ? null : item.orbit;
  const kind: HoverKind = "target" in item ? "orbit" : newTab ? "pop" : "grow";
  // SMIL keeps the dot exactly on the path in every engine; it only runs while the item is hovered or focused
  const startOrbit = () => {
    try {
      orbitRef.current?.beginElement();
    } catch { /* no SMIL: the icon still grows */ }
  };
  const stopOrbit = () => {
    try {
      orbitRef.current?.endElement();
    } catch { /* no SMIL */ }
  };
  const engageClick = () => {
    onEngage();
    playSound("dockClick");
  };
  const props = {
    "aria-label": item.label,
    "aria-current": isActive ? ("location" as const) : undefined,
    [CURSOR_LABEL_ATTR]: item.cursorLabel,
    "data-hover": kind,
    className:
      "relative grid size-full place-items-center rounded-full outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--dock-ink)",
    onPointerEnter: (e: PointerEvent<HTMLElement>) => {
      onEngage();
      startOrbit();
      if (e.pointerType === "mouse") playSound("dockHover");   // a tap's synthetic enter is the click's job
    },
    onPointerLeave: stopOrbit,
    onFocus: () => {
      onEngage();
      startOrbit();
    },
    onBlur: stopOrbit,
  };
  const icon = (
    <span className="dock-icon-motion relative block">
      <span className={cx("block translate-y-(--dock-icon-dy)", item.id === "home" && "dock-logo")}>
        <span
          aria-hidden
          className="dock-icon block size-(--dock-icon)"
          style={{ "--icon": `url(${item.icon})` } as CSSProperties}
        />
        {orbit && (
          <svg aria-hidden viewBox="0 0 36 36" className="dock-orbit pointer-events-none absolute inset-0 size-(--dock-icon) overflow-visible">
            <circle r={DOCK_HOVER.dotR} fill="var(--dock-ink)">
              <animateMotion ref={orbitRef} dur={`${DOCK_HOVER.orbitS}s`} repeatCount="indefinite" begin="indefinite" path={orbit} />
            </circle>
          </svg>
        )}
      </span>
    </span>
  );

  if ("target" in item) {
    // Same-page sections: scroll there (smooth via the portfolio's scroll-behavior) without adding a #hash.
    const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
      onEngage();
      playSound("dockClick");
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      const top = scrollTo?.();
      if (top != null) window.scrollTo({ top });
      else document.getElementById(item.target)?.scrollIntoView();
    };
    return <a href={`#${item.target}`} {...props} onClick={onClick}>{icon}</a>;
  }
  if ("href" in item) {
    return (
      <a href={item.href} target={newTab ? "_blank" : undefined} rel="noopener noreferrer" {...props} onClick={engageClick}>{icon}</a>
    );
  }
  return (
    <SiteLink href={RESUME_PATH[variant]} target={newTab ? "_blank" : undefined} {...props} onClick={engageClick}>{icon}</SiteLink>
  );
}
