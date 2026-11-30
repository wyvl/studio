import { useEffect, useState, type RefObject } from "react";

// Whether the engine can bend a backdrop (an SVG filter in backdrop-filter): Chromium only. iOS browsers are
// all WebKit, and their user agents (CriOS, EdgiOS…) don't say "Chrome/". See portfolio/components/GlassRefraction.tsx.
export function useBendsBackdrop() {
  const [bends] = useState(() => /Chrome\//.test(navigator.userAgent));
  return bends;
}

// An element's rendered size in whole px, kept current with a ResizeObserver.
export function useElementSize(ref: RefObject<HTMLElement | null>) {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ w: Math.round(width), h: Math.round(height) });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return size;
}
