import { useLayoutEffect, useState } from "react";

// The live height of the element with this id (tracked with a ResizeObserver), or
// `fallback` until it's measured.
export default function useElementHeight(elementId: string, fallback: number) {
  const [height, setHeight] = useState(fallback);

  useLayoutEffect(() => {
    const el = document.getElementById(elementId);
    if (!el) return;
    const measure = () => setHeight(el.getBoundingClientRect().height);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [elementId]);

  return height;
}
