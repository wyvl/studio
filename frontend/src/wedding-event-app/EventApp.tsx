import { useEffect, useMemo, useState } from "react";

import BottomNav from "./components/layout/BottomNav";
import GalleryView from "./components/gallery/GalleryView";
import Header from "./components/layout/Header";
import Infos, { InfoKey } from "./components/info/Infos";
import Feed from "./components/feed/Feed";
import GuestbookPage from "./components/guestbook/GuestbookPage";
import ProfilePage from "./components/profile/ProfilePage";
import PrizePage from "./PrizePage";
import SlideOver from "./components/layout/SlideOver";
import NotificationsPanel from "./components/notifications/NotificationsPanel";
import StoryViewer from "./components/stories/StoryViewer";
import AddPhotosPage from "./components/feed/AddPhotosPage";
import { LOCAL_STORY_VIDEOS } from "./data/storySlides";
import usePhotoPosts from "./hooks/usePhotoPosts";
import useCallerNominations from "./hooks/useCallerNominations";
import usePinnedPost from "./hooks/usePinnedPost";
import useStories from "./hooks/useStories";
import useCurrentUser from "./hooks/useCurrentUser";
import useNotifications from "./hooks/useNotifications";
import useStoryCircles from "./hooks/useStoryCircles";
import useEventNav, { scrollToTop } from "./hooks/useEventNav";
import useUserParamLogin from "./hooks/useUserParamLogin";
import useElementHeight from "./hooks/useElementHeight";
import usePreloadVideos from "./hooks/usePreloadVideos";
import useBeforeUnloadGuard from "./hooks/useBeforeUnloadGuard";
import { CurrentUserProvider } from "./hooks/CurrentUserProvider";
import { PhotoPostsProvider } from "./hooks/PhotoPostsProvider";
import { StoriesProvider } from "./hooks/StoriesProvider";
import { NotificationsProvider } from "./hooks/NotificationsProvider";
import type { StoryPlaylistItem } from "./utils/storyCircles";
import { StoryPerson } from "./utils/stories";
import { PhotoPost } from "./utils/photoPosts";

const EventAppInner: React.FC = () => {
  // Space the content clears the fixed Header with. Measured from the real
  // element rather than hard-coded so it stays correct when the header renders
  // taller than expected (script font, device pixel rounding) - otherwise
  // scrolling "to the top" tucks the first row under the bar.
  const headerHeight = useElementHeight("event-header", 35);
  const [bgUploading, setBgUploading] = useState(false);
  const { userId, user, login, refetch: refetchUser } = useCurrentUser();
  const callerPermissions = user?.permissions ?? [];
  const { unreadCount, markAllRead } = useNotifications();

  useUserParamLogin(userId, login);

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

  const { view, goToView, refreshView, activePanel, openPanel, closePanel, guestbookRefreshNonce, prizeRefreshNonce } =
    useEventNav({ refetchPhotoPosts, refetchStories, refetchUser, dismissPinnedPost });

  // Mark everything read the moment the notifications panel opens (v1: no per-row
  // granularity). Optimistic inside the hook, so the header dot hides immediately.
  useEffect(() => {
    if (activePanel === "notifications") markAllRead();
  }, [activePanel, markAllRead]);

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

  // The bundled story videos, so opening a story circle plays instantly.
  usePreloadVideos(LOCAL_STORY_VIDEOS);

  const { hasDemoStories, hasDemo1Stories, readIds, readLoaded, playlist, markRead } =
    useStoryCircles(userId, stories);
  const [viewerStartIndex, setViewerStartIndex] = useState<number | null>(null);
  const [viewerItems, setViewerItems] = useState<StoryPlaylistItem[] | null>(null);

  // Moving between in-app tabs doesn't interrupt a background upload (the request
  // keeps running), so only guard a real page unload — closing or reloading the
  // tab is what actually aborts it.
  useBeforeUnloadGuard(bgUploading);

  // A refetch() (Home re-tap, Invalid pageToken recovery, new post) resets both
  // lists to their first page — snap the current list back to the top when it does.
  useEffect(() => {
    if (listResetNonce > 0) scrollToTop();
  }, [listResetNonce]);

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
        onAddPhoto={() => openPanel("upload")}
        onOpenNotifications={() => openPanel("notifications")}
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
                  className="fixed inset-0 bg-[url('/shared/wedding/paper-texture.jpg')] bg-center bg-no-repeat "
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
          onView={markRead}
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
