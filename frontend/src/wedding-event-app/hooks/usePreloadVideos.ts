import { useEffect } from "react";

// Warms the browser cache for these videos on mount so playback can start without
// a visible buffering pause. Pass a stable (module-level) array.
export default function usePreloadVideos(urls: readonly string[]) {
  useEffect(() => {
    const els = urls.map((url) => {
      const v = document.createElement("video");
      v.preload = "auto";
      v.muted = true;
      v.src = url;
      v.load();
      return v;
    });
    return () => {
      for (const v of els) {
        v.removeAttribute("src");
        v.load();
      }
    };
  }, [urls]);
}
