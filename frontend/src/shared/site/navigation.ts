import { isSitePath, normalizePath, type SitePath } from './routes';

// Same-tab navigation between the site routes, without a router library.

type ScrollState = { scrollY?: number };

const NAVIGATE_EVENT = 'site:navigate';

// React re-renders the page on Back, so the browser can't restore scroll itself.
if ('scrollRestoration' in history) {
  history.scrollRestoration = 'manual';
}

// On a browser reload, clear any stale scrollY from history.state so the page starts at the top.
const navEntry =
  typeof performance !== 'undefined'
    ? (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)
    : undefined;
if (navEntry?.type === 'reload' && (history.state as ScrollState | null)?.scrollY) {
  history.replaceState({ ...(history.state as ScrollState), scrollY: 0 }, '');
}

export function currentPath(): string {
  return normalizePath(location.pathname);
}

export function savedScrollY(): number {
  return (history.state as ScrollState | null)?.scrollY ?? 0;
}

export function navigate(to: SitePath): void {
  history.replaceState({ ...(history.state as ScrollState | null), scrollY: window.scrollY }, '');
  history.pushState({ scrollY: 0 }, '', to);
  window.dispatchEvent(new Event(NAVIGATE_EVENT));
}

export function subscribe(callback: () => void): () => void {
  window.addEventListener('popstate', callback);
  window.addEventListener(NAVIGATE_EVENT, callback);
  return () => {
    window.removeEventListener('popstate', callback);
    window.removeEventListener(NAVIGATE_EVENT, callback);
  };
}

// A link target this SPA can render: a site path, or an absolute URL on this origin.
export function isInAppHref(href: string): SitePath | null {
  let url: URL;
  try {
    url = new URL(href, location.href);
  } catch {
    return null;
  }
  if (url.origin !== location.origin) return null;
  const path = normalizePath(url.pathname);
  return isSitePath(path) ? path : null;
}
