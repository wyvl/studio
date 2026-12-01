// Runs `fn` once the browser is idle (after first paint and the hero's start-up work), or after `timeoutMs` at the
// latest. Safari has no requestIdleCallback: there it waits `fallbackMs`. Returns a cancel function.
// Used for set-up work that is costly but not needed for the first frame (PageSpeed: Total Blocking Time).
export function whenIdle(fn: () => void, timeoutMs = 2000, fallbackMs = 300): () => void {
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(fn, { timeout: timeoutMs });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(fn, fallbackMs);
  return () => window.clearTimeout(id);
}
