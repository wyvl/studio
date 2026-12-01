// Reads the hero's layout from the DOM into the Geom the scroll choreography works in.
import { STAGE } from "../data/hero";
import { COMPANION } from "../data/scroll";
import type { Geom } from "./choreographyMath";

const px = (el: Element, prop: string) => parseFloat(getComputedStyle(el).getPropertyValue(prop)) || 0;

// pin: the pinned hero box; stage: the scaled stage inside it; dock: the bottom dock;
// host: the element carrying --safe-top/right/left.
export function measureGeom(pin: HTMLElement, stage: HTMLElement, dock: HTMLElement, host: HTMLElement): Geom {
  const pinRect = pin.getBoundingClientRect();
  const stageRect = stage.getBoundingClientRect();
  const vw = document.documentElement.clientWidth;
  return {
    vh: Math.min(pin.clientHeight, window.innerHeight),
    vw,
    stage: { left: stageRect.left - pinRect.left, top: stageRect.top - pinRect.top },
    s: stageRect.width / STAGE.width,
    dockTop: dock.offsetTop,
    dockH: dock.offsetHeight,
    dockBottom: px(dock, "--dock-bottom"),
    safe: { top: px(host, "--safe-top"), right: px(host, "--safe-right"), left: px(host, "--safe-left") },
    phone: vw <= COMPANION.phoneMax,
  };
}
