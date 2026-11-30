import { useLayoutEffect } from "react";
import PortfolioPage from "../../portfolio/PortfolioPage";
import ResumePage from "../../resume/ResumePage";
import usePathname from "./hooks/usePathname";
import { savedScrollY } from "./navigation";
import { isSitePath, SITE_ROUTES } from "./routes";

// Portfolio + resume single-page app: picks the page from the path. Links between the pages
// navigate in the same tab (navigation.ts); Back restores the scroll position.
export default function SiteApp() {
  const path = usePathname();
  const known = isSitePath(path);

  useLayoutEffect(() => {
    if (!known) {
      // mirrors public/404.html (Firebase only rewrites known paths, so this is defensive)
      location.replace("/");
      return;
    }
    // Pages render synchronously from bundled data, so the document height is final here.
    // "instant": the portfolio's smooth scroll-behavior would otherwise animate the jump.
    window.scrollTo({ top: savedScrollY(), behavior: "instant" });
  }, [path, known]);

  if (!known) return null;

  const route = SITE_ROUTES[path];
  switch (route.kind) {
    case "portfolio":
      return <PortfolioPage key={path} variant={route.variant} redesign={"redesign" in route} />;
    case "resume":
      return <ResumePage key={path} variant={route.variant} />;
    default: {
      const exhaustive: never = route;
      return exhaustive;
    }
  }
}
