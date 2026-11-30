import { useEffect } from "react";

import InvitationApp from "../../wedding-invitation/InvitationApp";
import { IMAGE_URLS } from "../../wedding-invitation/data/firstPaintImages";
import EventApp from "../../wedding-event-app/EventApp";
import publicAssets from "virtual:public-assets";

// The invitation tabs gate their own loading screen on these first-paint backgrounds
// (IMAGE_URLS); everything else in public/ — map pins, outfits, guest
// avatars, story stills, plus non-image assets (song, story videos) — is warmed in the
// background once the app is idle so nothing pops in while scrolling the tabs or opening
// the event app.
const FIRST_PAINT_IMAGE_URLS = new Set(IMAGE_URLS);
const DEFERRED_IMAGE_URLS = publicAssets.images.filter(
  (url) => !FIRST_PAINT_IMAGE_URLS.has(url)
);
const DEFERRED_ASSET_URLS = publicAssets.other;

// app.html serves both wedding screens; pick one from the URL.
function App() {
  const isEventAppPage = window.location.pathname.replace(/\/$/, "") === "/wedding-event-app";

  useEffect(() => {
    window.scrollTo(0, 0);

    // Images decode via Image(); other assets (song, videos) go through low-priority
    // <link rel="prefetch">.
    const prefetchLinks: HTMLLinkElement[] = [];
    const preloadRest = () => {
      DEFERRED_IMAGE_URLS.forEach((url) => {
        const img = new Image();
        img.src = url;
      });
      DEFERRED_ASSET_URLS.forEach((url) => {
        const link = document.createElement("link");
        link.rel = "prefetch";
        link.href = url;
        document.head.appendChild(link);
        prefetchLinks.push(link);
      });
    };
    const idleHandle =
      window.requestIdleCallback?.(preloadRest) ??
      window.setTimeout(preloadRest, 2000);
    return () => {
      window.cancelIdleCallback?.(idleHandle);
      window.clearTimeout(idleHandle);
      prefetchLinks.forEach((link) => link.remove());
    };
  }, []);

  if (isEventAppPage) {
    return (
      <div className="relative overflow-x-hidden min-h-screen bg-white">
        <EventApp />
      </div>
    );
  }

  return <InvitationApp />;
}

export default App
