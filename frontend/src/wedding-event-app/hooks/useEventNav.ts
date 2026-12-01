import { useEffect, useState } from "react";

export type PanelKey = "notifications" | "upload" | null;
export type View = "feed" | "gallery" | "upload" | "guestbook" | "profile" | "prize";

interface Refreshers {
  refetchPhotoPosts: () => unknown;
  refetchStories: () => unknown;
  refetchUser: () => unknown;
  dismissPinnedPost: () => void;
}

export const scrollToTop = () => window.scrollTo({ top: 0, behavior: "auto" });

// The event app's bottom-nav tab and its slide-over panel. Switching (or re-tapping)
// a tab scrolls to the top and pulls fresh content for it.
export default function useEventNav({ refetchPhotoPosts, refetchStories, refetchUser, dismissPinnedPost }: Refreshers) {
  const [view, setView] = useState<View>("feed");
  const [activePanel, setActivePanel] = useState<PanelKey>(null);
  // Bumped when the Guestbook tab is re-tapped while already open, to force
  // GuestbookPage to refetch its list (a remount doesn't happen in that case).
  const [guestbookRefreshNonce, setGuestbookRefreshNonce] = useState(0);
  // Bumped when the Prize tab is re-tapped while already open, to force
  // PrizePage to refetch (it stays mounted, so a remount doesn't happen).
  const [prizeRefreshNonce, setPrizeRefreshNonce] = useState(0);

  // Re-tapping a tab (or switching to it) always pulls fresh content for that tab.
  // Feed/Gallery share the persistent PhotoPostsProvider + StoriesProvider, so a
  // remount alone wouldn't refetch; Guestbook stays mounted once opened, so a
  // nonce bump is what forces it to refetch.
  const refreshView = (target: View) => {
    if (target === "feed" || target === "gallery") {
      void refetchPhotoPosts();
      void refetchStories();
    }
    if (target === "guestbook") setGuestbookRefreshNonce((n) => n + 1);
    if (target === "prize") setPrizeRefreshNonce((n) => n + 1);
    if (target === "profile") refetchUser();
  };

  const goToView = (next: View) => {
    scrollToTop();
    dismissPinnedPost();
    setView(next);
    refreshView(next);
  };

  // Jump back to the top whenever the tab changes, after the new view renders.
  useEffect(() => {
    scrollToTop();
  }, [view]);

  return {
    view,
    goToView,
    refreshView,
    activePanel,
    openPanel: setActivePanel,
    closePanel: () => setActivePanel(null),
    guestbookRefreshNonce,
    prizeRefreshNonce,
  };
}
