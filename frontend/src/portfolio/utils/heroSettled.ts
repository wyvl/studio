// "The hero is on screen": set once the first-screen loader (PageLoader) has gone, i.e. after the page's LCP paint.
// Work that isn't needed for that first screen (the folder cards' images, the PORTFOLIO word's web font) waits for
// it, so it doesn't compete with the hero for a slow phone connection (PageSpeed: Largest Contentful Paint).
let settled = false;
const listeners = new Set<() => void>();

export function markHeroSettled(): void {
  if (settled) return;
  settled = true;
  listeners.forEach((fn) => fn());
  listeners.clear();
}

export function isHeroSettled(): boolean {
  return settled;
}

// Runs `fn` once the hero has settled (at once if it already has). Returns a cancel function.
export function onHeroSettled(fn: () => void): () => void {
  if (settled) {
    fn();
    return () => {};
  }
  listeners.add(fn);
  return () => listeners.delete(fn);
}
