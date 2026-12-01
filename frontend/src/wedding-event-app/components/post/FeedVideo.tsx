import { useEffect, useRef, useState } from "react";
import { FEED_STILL, VIDEO_STREAM, mediaUrl } from "../../utils/mediaCache";

// Autoplaying feed video: plays (muted) once at least half of it is on screen, pauses
// when it scrolls out, and offers a "Watch again" button after it ends.
const FeedVideo: React.FC<{
  mediaItemId?: string | null;
  baseUrl: string;
  processing?: boolean;
}> = ({ mediaItemId, baseUrl, processing = false }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [ended, setEnded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  // The poster still is a Google Photos image — show the shimmer placeholder
  // until it (and the video) are ready, matching the feed's photo posts.
  const [posterLoaded, setPosterLoaded] = useState(false);
  // The stream itself goes direct to Google (opaque cross-origin media can't be
  // cached usefully); the poster still is served from the media cache.
  const src = mediaUrl(mediaItemId, baseUrl, VIDEO_STREAM) ?? `${baseUrl}${VIDEO_STREAM}`;
  const poster = mediaUrl(mediaItemId, baseUrl, FEED_STILL) ?? undefined;

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      },
      { threshold: [0, 0.5, 1] }
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  const watchAgain = () => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = 0;
    setEnded(false);
    video.play().catch(() => {});
  };

  // While Google Photos is still transcoding the upload, the =dv stream 404s but
  // the still frame (=w… poster) is already available — show that with a badge
  // instead of an endless spinner. On a hard error, fall back to a message.
  if (processing || failed) {
    if (failed || !poster) {
      return (
        <div className="w-full aspect-square bg-gray-100 flex flex-col items-center justify-center gap-1 text-gray-400 text-xs px-4 text-center">
          <span>{failed ? "Video couldn't be loaded." : "Video is still processing…"}</span>
          <span>{failed ? "Try refreshing in a moment." : "It'll play here in a minute."}</span>
        </div>
      );
    }
    return (
      <div className={`relative w-full ${posterLoaded ? "" : "aspect-square"}`}>
        {!posterLoaded && <div className="absolute inset-0 shimmer" />}
        <img
          src={poster}
          alt="Video preview"
          onLoad={() => setPosterLoaded(true)}
          onError={() => setPosterLoaded(true)}
          className={`w-full h-auto select-none transition-opacity duration-300 ${
            posterLoaded ? "opacity-100" : "opacity-0"
          }`}
        />
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/30">
          <span className="rounded-full bg-white/20 px-4 py-2 text-xs font-medium text-grey-600 text-center backdrop-blur-xl">
            <p className="font-semibold">Processing video…</p>
            <p>It might take a long while…</p>
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative w-full ${loading && !posterLoaded ? "aspect-square" : ""}`}>
      {loading && !posterLoaded && <div className="absolute inset-0 shimmer" />}
      {loading && poster && (
        <img
          src={poster}
          alt="Video preview"
          onLoad={() => setPosterLoaded(true)}
          onError={() => setPosterLoaded(true)}
          className={`w-full h-auto select-none transition-opacity duration-300 ${
            posterLoaded ? "opacity-100" : "opacity-0"
          }`}
        />
      )}
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        muted
        playsInline
        controls
        preload="metadata"
        onLoadStart={() => setLoading(true)}
        onWaiting={() => setLoading(true)}
        onCanPlay={() => setLoading(false)}
        onPlaying={() => setLoading(false)}
        onPlay={() => setEnded(false)}
        onEnded={() => setEnded(true)}
        onError={() => {
          setLoading(false);
          setFailed(true);
        }}
        className={`select-none w-full h-auto ${
          loading ? "absolute inset-0 opacity-0 pointer-events-none" : "bg-gray-200"
        }`}
      />
      {loading && posterLoaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/20 pointer-events-none">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/50 border-t-white" />
        </div>
      )}
      {!loading && ended && (
        <button
          type="button"
          onClick={watchAgain}
          className="absolute pt-20 inset-0 flex flex-col items-center justify-center gap-2 bg-black/40 text-white text-sm font-medium"
        >
          Watch again
        </button>
      )}
    </div>
  );
};

export default FeedVideo;
