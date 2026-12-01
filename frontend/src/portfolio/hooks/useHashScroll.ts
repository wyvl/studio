import { useEffect, useState } from "react";
import { savedScrollY } from "../../shared/site/navigation";

// #hash → where to scroll (document y), or null while that place isn't laid out yet.
export type HashTargets = Record<string, () => number | null>;

const WAIT_MS = 4000;   // how long to wait for a lazy target (the footer chunk, the folder's geometry) to appear

// Deep links on the redesigned portfolio: /#credit, /design#portfolio, … The page's sections are laid out late (the
// loader covers it until the hero's images decode, the footer is lazy), so the browser's own jump can't find them:
// once `ready`, scroll there ourselves, retrying each frame until the target resolves. Also follows later hash
// changes. A Back navigation that already restores a scroll position wins over the hash.
export default function useHashScroll(targets: HashTargets, ready: boolean): void {
  const [stable] = useState(() => targets);

  useEffect(() => {
    if (!ready) return;
    let raf = 0;
    const go = (behavior: ScrollBehavior) => {
      cancelAnimationFrame(raf);
      const find = stable[decodeURIComponent(location.hash.slice(1)).toLowerCase()];
      if (!find) return;
      const until = performance.now() + WAIT_MS;
      const tick = () => {
        const top = find();
        if (top != null) window.scrollTo({ top, behavior });
        else if (performance.now() < until) raf = requestAnimationFrame(tick);
      };
      tick();
    };
    if (savedScrollY() === 0) go("instant");
    const onHash = () => go("smooth");
    window.addEventListener("hashchange", onHash);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("hashchange", onHash);
    };
  }, [ready, stable]);
}

// The document y of an element's top, or null if it isn't in the page yet.
export function elementTop(id: string): number | null {
  const el = document.getElementById(id);
  return el ? el.getBoundingClientRect().top + window.scrollY : null;
}
