import { useEffect, useLayoutEffect, useMemo, useState } from "react";

import BottomNav from "./components/BottomNav";
import GalleryView from "./components/GalleryView";
import Header from "./components/Header";
import Infos, { InfoKey } from "./components/Infos";
import Feed from "./components/Feed";
import GuestbookPage from "./components/GuestbookPage";
import ProfilePage from "./components/ProfilePage";
import PrizePage from "./PrizePage";
import SlideOver from "./components/SlideOver";
import NotificationsPanel from "./components/NotificationsPanel";
import StoryViewer, { StoryPlaylistItem, StorySlide } from "./components/StoryViewer";
import AddPhotosPage from "./components/AddPhotosPage";
import usePhotoPosts from "./hooks/usePhotoPosts";
import useCallerNominations from "./hooks/useCallerNominations";
import usePinnedPost from "./hooks/usePinnedPost";
import useStories from "./hooks/useStories";
import useCurrentUser from "./hooks/useCurrentUser";
import { CurrentUserProvider } from "./hooks/CurrentUserProvider";
import { PhotoPostsProvider } from "./hooks/PhotoPostsProvider";
import { StoriesProvider } from "./hooks/StoriesProvider";
import { NotificationsProvider } from "./hooks/NotificationsProvider";
import useNotifications from "./hooks/useNotifications";
import { buildInfoOrder } from "./utils/infoOrder";
import { fetchReadTimestamps, markInfoRead, ReadTimestamps } from "./utils/infoReads";
import { StoryPerson } from "./utils/stories";
import { PhotoPost } from "./utils/photoPosts";
import { verifyUserId } from "./utils/currentUser";

// Hard-coded video slides for the "Timeline" story circle, in order. Files live in
// frontend/public/timeline-stories/ and are served from the site root.
const TIMELINE_STORY_SLIDES: StorySlide[] = [
  { url: "/wedding-event-app/timeline-stories/1.mp4", mediaType: "video/mp4" },
  { url: "/wedding-event-app/timeline-stories/2.mp4", mediaType: "video/mp4" },
  { url: "/wedding-event-app/timeline-stories/3.mp4", mediaType: "video/mp4" },
];

// Hard-coded initial slides shown first in each story circle, before any slides
// attached from posts. Files live in frontend/public/other-stories/.
const INITIAL_STORY_SLIDES: Record<string, StorySlide[]> = {
  ceremony: [{ url: "/wedding-event-app/other-stories/ceremony.mp4", mediaType: "video/mp4" }],
  vow: [
    { url: "/wedding-event-app/other-stories/vow1.jpg" },
    { url: "/wedding-event-app/other-stories/vow2.jpg" },
  ],
  iceCream: [{ url: "/wedding-event-app/other-stories/icecream.jpg" }],
  reception: [
    { url: "/wedding-event-app/other-stories/seatingplan.png" },
    { url: "/wedding-event-app/other-stories/menu.mp4", mediaType: "video/mp4" },
  ],
};

// Local story videos bundled with the site. Preloaded as soon as the event app
// mounts so opening a story circle plays instantly instead of buffering.
const LOCAL_STORY_VIDEOS: string[] = [
  ...TIMELINE_STORY_SLIDES,
  ...Object.values(INITIAL_STORY_SLIDES).flat(),
]
  .map((slide) => slide.url)
  .filter((url) => url.endsWith(".mp4"));

type PanelKey = "notifications" | "upload" | null;
type View = "feed" | "gallery" | "upload" | "guestbook" | "profile" | "prize";

const formatEventTime = (iso: string): string =>
  new Date(iso).toLocaleString(undefined, {
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
  });

const EventAppInner: React.FC = () => {
  const [activePanel, setActivePanel] = useState<PanelKey>(null);
  const [view, setView] = useState<View>("feed");
  // Space the content clears the fixed Header with. Measured from the real
  // element rather than hard-coded so it stays correct when the header renders
  // taller than expected (script font, device pixel rounding) - otherwise
  // scrolling "to the top" tucks the first row under the bar.
  const [headerHeight, setHeaderHeight] = useState(35);
  const [bgUploading, setBgUploading] = useState(false);
  // Bumped when the Guestbook tab is re-tapped while already open, to force
  // GuestbookPage to refetch its list (a remount doesn't happen in that case).
  const [guestbookRefreshNonce, setGuestbookRefreshNonce] = useState(0);
  // Bumped when the Prize tab is re-tapped while already open, to force
  // PrizePage to refetch (it stays mounted, so a remount doesn't happen).
  const [prizeRefreshNonce, setPrizeRefreshNonce] = useState(0);
  const { userId, user, login, refetch: refetchUser } = useCurrentUser();
  const callerPermissions = user?.permissions ?? [];
  const { unreadCount, markAllRead } = useNotifications();

  // Mark everything read the moment the notifications panel opens (v1: no per-row
  // granularity). Optimistic inside the hook, so the header dot hides immediately.
  useEffect(() => {
    if (activePanel === "notifications") markAllRead();
  }, [activePanel, markAllRead]);

  // Keep the content spacer in sync with the fixed Header's actual height.
  useLayoutEffect(() => {
    const el = document.getElementById("event-header");
    if (!el) return;
    const measure = () => setHeaderHeight(el.getBoundingClientRect().height);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("user")?.trim();
    if (!param) return;

    const stripUserParam = () => {
      const url = new URL(window.location.href);
      url.searchParams.delete("user");
      window.history.replaceState({}, "", url);
    };

    // Already logged in as this user - nothing to verify.
    if (userId === param) {
      stripUserParam();
      return;
    }

    // Debounce: if this effect re-runs (or the component unmounts) before the
    // delay elapses, cancel the pending verify so only the last call fires.
    const timer = setTimeout(() => {
      verifyUserId(param)
        .then((profile) => {
          if (profile) {
            console.log(`Logging in as user ${profile.id} from the user param`);
            login(profile);
          } else {
            console.warn(`Invalid user id in the user param: ${param}`);
          }
        })
        .catch(() => {
          /* invalid user id - ignore and act as if not logged in */
        })
        .finally(stripUserParam);
    }, 500);

    return () => {
      clearTimeout(timer);
    };
  }, [login, userId]);
  
  const {
    feedPosts,
    galleryPosts,
    loading: photoPostsLoading,
    error: photoPostsError,
    refetch: refetchPhotoPosts,
    updateLike: updatePhotoPostLike,
    updateCommentCount: updatePhotoPostCommentCount,
    updatePost: updatePhotoPost,
    removePost: removePhotoPost,
    feedHasMore,
    feedLoadingMore,
    feedLoadMoreError,
    loadMoreFeed,
    galleryHasMore,
    galleryLoadingMore,
    galleryLoadMoreError,
    loadMoreGallery,
    setGalleryFilter,
    galleryFiltering,
    galleryFilterError,
    listResetNonce
  } = usePhotoPosts();

  const {
    pinnedPost,
    loading: pinnedPostLoading,
    focusPinnedPost,
    dismissPinnedPost,
    patchPinnedPost,
  } = usePinnedPost(userId ?? undefined);

  // Set when a comment notification is tapped so the pinned post opens its comment
  // modal once loaded. The nonce is bumped on each tap so repeated taps
  // (even on the same post) re-open it.
  const [commentFocus, setCommentFocus] = useState<{ postId: string; nonce: number } | null>(null);

  const { stories, attach: attachStory, detach: detachStory, refetch: refetchStories } = useStories();

  // Which feed/gallery posts the caller has already nominated for a prize, so the
  // prize icon renders filled. Refetched after they change a nomination.
  const { nominatedPostIds, refetch: refetchNominations } = useCallerNominations(
    userId ?? undefined
  );

  const storiesByPostId = useMemo(() => {
    const map: Record<string, typeof stories> = {};
    for (const s of stories) {
      if (s.photoPostId) (map[s.photoPostId] ??= []).push(s);
    }
    return map;
  }, [stories]);

  const handleAttachStory = async (photoPostId: string, person: StoryPerson) => {
    if (!userId) return;
    await attachStory(photoPostId, person, userId);
  };
  const handleDetachStory = async (storyId: string) => {
    if (!userId) return;
    await detachStory(storyId, userId);
  };

  // Warm the browser cache for the bundled story videos on first mount so the
  // StoryViewer can start playback without a visible buffering pause.
  useEffect(() => {
    const els = LOCAL_STORY_VIDEOS.map((url) => {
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
  }, []);

  const [readAt, setReadAt] = useState<ReadTimestamps>({});
  const [readLoaded, setReadLoaded] = useState(false);
  const [viewerStartIndex, setViewerStartIndex] = useState<number | null>(null);
  const [viewerItems, setViewerItems] = useState<StoryPlaylistItem[] | null>(null);

  useEffect(() => {
    if (!userId) {
      setReadAt({});
      setReadLoaded(false);
      return;
    }
    fetchReadTimestamps(userId)
      .then(setReadAt)
      .catch((error) => console.error("Error fetching read state:", error))
      .finally(() => setReadLoaded(true));
  }, [userId]);

  const hasDemoStories = stories.some((s) => s.person === "demo" && s.baseUrl);
  const hasDemo1Stories = stories.some((s) => s.person === "demo1" && s.baseUrl);

  // Newest story timestamp per circle. A circle counts as read only if this user's
  // last-read time is at or after this - so a freshly-posted story makes it unread
  // again for everyone, not just users who hadn't opened it yet.
  const latestStoryTimeByKey: Record<string, string> = {};
  for (const s of stories) {
    if (!s.createdAt) continue;
    if (!latestStoryTimeByKey[s.person] || s.createdAt > latestStoryTimeByKey[s.person]) {
      latestStoryTimeByKey[s.person] = s.createdAt;
    }
  }

  const ALL_INFO_KEYS = ["timeline", "ceremony", "vow", "iceCream", "reception", "demo", "demo1"];
  const readIds = new Set(
    ALL_INFO_KEYS.filter((key) => {
      const readTimestamp = readAt[key];
      if (!readTimestamp) return false;
      const latestContentTime = latestStoryTimeByKey[key];
      if (latestContentTime && latestContentTime > readTimestamp) return false;
      return true;
    })
  );

  const orderedInfos = buildInfoOrder({
    hasDemoStories,
    hasDemo1Stories,
    isDemoRead: readIds.has("demo"),
    isDemo1Read: readIds.has("demo1"),
  });

  const STORYABLE_KEYS = new Set(["demo", "demo1", "ceremony", "vow", "iceCream", "reception"]);

  const playlist: StoryPlaylistItem[] = orderedInfos
    .map((item) => {
      if (item.key === "timeline") {
        return { key: item.key, label: item.label, slides: TIMELINE_STORY_SLIDES };
      }

      if (STORYABLE_KEYS.has(item.key)) {
        const postedSlides = stories
          .filter((s) => s.person === item.key && s.baseUrl)
          .map((s) => ({ url: s.baseUrl as string, mediaType: s.mimeType }));

        const slides = [...(INITIAL_STORY_SLIDES[item.key] ?? []), ...postedSlides];
        if (slides.length > 0) {
          return { key: item.key, label: item.label, slides };
        }
      }

      return {
        key: item.key,
        label: item.label,
        slides: [
          {
            url: item.background as string,
            caption: item.time ? formatEventTime(item.time) : undefined,
          },
        ],
      };
    })
    .filter((item) => item.slides.length > 0);

  // Moving between in-app tabs doesn't interrupt a background upload (the request
  // keeps running), so only guard a real page unload — closing or reloading the
  // tab is what actually aborts it.
  useEffect(() => {
    if (!bgUploading) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [bgUploading]);

  const closePanel = () => setActivePanel(null);

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: "auto" });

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

  // A refetch() (Home re-tap, Invalid pageToken recovery, new post) resets both
  // lists to their first page — snap the current list back to the top when it does.
  useEffect(() => {
    if (listResetNonce > 0) scrollToTop();
  }, [listResetNonce]);

  const handleMarkRead = (key: string) => {
    if (!userId) return;
    const now = new Date().toISOString();
    setReadAt((prev) => ({ ...prev, [key]: now }));
    markInfoRead(userId, key)
      .then(setReadAt)
      .catch((error) => console.error("Error marking info as read:", error));
  };

  // The pinned notification post is prepended as the first row of the feed so Feed
  // renders it like any other post. Filter it out of the rest of the list so it
  // never appears twice (it may also be in the first feed page).
  const displayFeedPosts = useMemo(
    () =>
      pinnedPost
        ? [pinnedPost, ...feedPosts.filter((p) => p.id !== pinnedPost.id)]
        : feedPosts,
    [pinnedPost, feedPosts]
  );

  // Feed's callbacks fire for every row, including the merged-in pinned one, so they
  // keep the feed store and usePinnedPost's copy in sync. patchPinnedPost is a no-op
  // when the id isn't the pinned post's.
  const handleFeedLikeToggled = (id: string, likeCount: number, liked: boolean) => {
    patchPinnedPost(id, { likeCount, likedByCallerUserID: liked });
    updatePhotoPostLike(id, likeCount, liked);
  };
  const handleFeedCommentCountChanged = (id: string, commentCount: number) => {
    patchPinnedPost(id, { commentCount });
    updatePhotoPostCommentCount(id, commentCount);
  };
  const handleFeedEdited = (post: PhotoPost) => {
    patchPinnedPost(post.id, post);
    updatePhotoPost(post.id, post);
  };
  const handleFeedDeleted = (id: string) => {
    if (pinnedPost?.id === id) dismissPinnedPost();
    removePhotoPost(id);
  };

  const handleSelectInfo = (key: InfoKey) => {
    const index = playlist.findIndex((item) => item.key === key);
    if (index !== -1) {
      setViewerItems(playlist);
      setViewerStartIndex(index);
    }
  };

  return (
    <div className="w-full min-h-screen bg-white font-['Outfit'] pb-24">
      <Header
        onAddPhoto={() => setActivePanel("upload")}
        onOpenNotifications={() => setActivePanel("notifications")}
        unreadCount={unreadCount}
        showAddPhoto={view !== "guestbook"}
      />

      <div className="max-w-lg mx-auto w-full" style={{ paddingTop: headerHeight }}>
        {view === "feed" && (
          <>
            <Infos
              hasDemoStories={hasDemoStories}
              hasDemo1Stories={hasDemo1Stories}
              readIds={readIds}
              readLoaded={readLoaded}
              onSelect={handleSelectInfo}
            />
            <Feed
              photoPosts={displayFeedPosts}
              loading={photoPostsLoading || pinnedPostLoading}
              error={photoPostsError}
              hasMore={feedHasMore}
              loadingMore={feedLoadingMore}
              loadMoreError={feedLoadMoreError}
              onLoadMore={loadMoreFeed}
              callerUserID={userId ?? undefined}
              callerPermissions={callerPermissions}
              storiesByPostId={storiesByPostId}
              onLikeToggled={handleFeedLikeToggled}
              onCommentCountChanged={handleFeedCommentCountChanged}
              onEdited={handleFeedEdited}
              onDeleted={handleFeedDeleted}
              onAttachStory={handleAttachStory}
              onDetachStory={handleDetachStory}
              nominatedPostIds={nominatedPostIds}
              onVoteChanged={refetchNominations}
              commentFocusPostId={commentFocus?.postId}
              commentFocusNonce={commentFocus?.nonce}
            />
          </>
        )}
        {view === "gallery" && (
          <GalleryView
            photos={galleryPosts}
            loading={photoPostsLoading}
            error={photoPostsError}
            hasMore={galleryHasMore}
            loadingMore={galleryLoadingMore}
            loadMoreError={galleryLoadMoreError}
            onLoadMore={loadMoreGallery}
            callerUserID={userId ?? undefined}
            callerPermissions={callerPermissions}
            storiesByPostId={storiesByPostId}
            onLikeToggled={updatePhotoPostLike}
            onCommentCountChanged={updatePhotoPostCommentCount}
            onEdited={(post) => updatePhotoPost(post.id, post)}
            onDeleted={removePhotoPost}
            onAttachStory={handleAttachStory}
            onDetachStory={handleDetachStory}
            nominatedPostIds={nominatedPostIds}
            onVoteChanged={refetchNominations}
            onReady={scrollToTop}
            filtering={galleryFiltering}
            filterError={galleryFilterError}
            onFilterChange={setGalleryFilter}
          />
        )}
        {view !== "feed" && view !== "gallery" && (
          <div className={`relative ${view === "guestbook" ? "min-h-screen" : ""}`}>
            {view === "guestbook" && (
              <div>
                <div
                  aria-hidden
                  className="fixed inset-0 bg-[url('/wedding-event-app/sand-bg.jpg')] bg-center bg-no-repeat opacity-75"
                  style={{ backgroundSize: "auto 100%" }}
                />
                <div className="relative">
                  <GuestbookPage refreshNonce={guestbookRefreshNonce} />
                </div>
              </div>
            )}
            {view === "upload" && (
              <AddPhotosPage
                onPosted={() => {
                  refetchPhotoPosts();
                  goToView("feed");
                }}
                backgroundUploading={bgUploading}
                onBackgroundUploadingChange={setBgUploading}
                onBackgroundComplete={refetchPhotoPosts}
              />
            )}
            {view === "profile" && (
              <div>
                <div
                  aria-hidden
                  className="fixed inset-0 bg-[url('/shared/wedding/paper-texture.png')] bg-center bg-no-repeat "
                  style={{ backgroundSize: "auto 100%" }}
                />
                <div className="relative z-10">
                  <ProfilePage />
                </div>
              </div>
              )}
            {view === "prize" && <PrizePage refreshNonce={prizeRefreshNonce} />}
          </div>
        )}
      </div>

      <BottomNav
        active={view === "feed" || view === "upload" ? "home" : view}
        onHome={() => {
          dismissPinnedPost();
          setCommentFocus(null);
          if (view !== "feed") goToView("feed");
          else refreshView("feed");
        }}
        onGallery={() => goToView("gallery")}
        onPrize={() => goToView("prize")}
        onGuestbook={() => goToView("guestbook")}
        onProfile={() => goToView("profile")}
      />

      {bgUploading && (
        <div className="fixed bottom-24 inset-x-0 z-50 mx-auto w-fit rounded-full bg-sky-500 px-4 py-2 text-xs text-white shadow-lg">
          Uploading video… keep the app open
        </div>
      )}

      <SlideOver isOpen={activePanel === "notifications"} onClose={closePanel} title="Notifications">
        <NotificationsPanel
          onNavigateToPost={(photoPostId, opts) => {
            closePanel();
            goToView("feed");
            void focusPinnedPost(photoPostId);
            if (opts?.openComments) {
              setCommentFocus((prev) => ({
                postId: photoPostId,
                nonce: (prev?.nonce ?? 0) + 1,
              }));
            }
          }}
        />
      </SlideOver>

      <SlideOver isOpen={activePanel === "upload"} onClose={closePanel} title="Add Photo Posts">
        <AddPhotosPage
          onPosted={() => {
            dismissPinnedPost();
            refetchPhotoPosts();
            closePanel();
          }}
          backgroundUploading={bgUploading}
          onBackgroundUploadingChange={setBgUploading}
          onBackgroundComplete={refetchPhotoPosts}
        />
      </SlideOver>

      {viewerStartIndex !== null && viewerItems && viewerItems.length > 0 && (
        <StoryViewer
          items={viewerItems}
          startIndex={viewerStartIndex}
          onClose={() => {
            setViewerStartIndex(null);
            setViewerItems(null);
          }}
          onView={handleMarkRead}
        />
      )}
    </div>
  );
};

const EventAppProviders: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { userId } = useCurrentUser();
  return (
    <PhotoPostsProvider callerUserID={userId ?? undefined}>
      <StoriesProvider>
        <NotificationsProvider callerUserID={userId ?? undefined}>{children}</NotificationsProvider>
      </StoriesProvider>
    </PhotoPostsProvider>
  );
};

const EventApp: React.FC = () => (
  <CurrentUserProvider>
    <EventAppProviders>
      <EventAppInner />
    </EventAppProviders>
  </CurrentUserProvider>
);

export default EventApp;
