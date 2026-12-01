import { useEffect, useState } from "react";
import type { PreloadImage } from "../data/preload";

// Fetch + decode each image off-DOM (it lands in the HTTP cache, so the real <img> paints at once).
// A failed image counts as done: it must never hold the page.
function preload(image: PreloadImage): Promise<void> {
  const img = new Image();
  img.decoding = "async";
  if (typeof image === "string") img.src = image;
  else {
    img.sizes = image.sizes;   // sizes and srcset before src, so the browser picks once
    img.srcset = image.srcSet;
    img.src = image.src;
  }
  return img.decode().catch(() => undefined);
}

// True once every src is loaded and decoded, or after timeoutMs, whichever comes first.
export default function useImagesReady(srcs: readonly PreloadImage[], timeoutMs: number): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    const done = () => {
      if (alive) setReady(true);
    };
    const timer = window.setTimeout(done, timeoutMs);
    void Promise.all(srcs.map(preload)).then(done);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [srcs, timeoutMs]);
  return ready;
}
