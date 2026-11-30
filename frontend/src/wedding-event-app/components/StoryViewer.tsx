import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

const SLIDE_DURATION_MS = 4500;
// Video slides run on a fixed timeline like Instagram stories: the progress bar
// counts down this whole span and the clip loops to fill it, so progress never
// stalls or jumps regardless of the video's own length.
const VIDEO_SLIDE_DURATION_MS = 30000;

export interface StorySlide {
  url: string;
  caption?: string;
  // When set to a "video/*" type, `url` is treated as a bare Google Photos baseUrl:
  // the poster comes from `=w1080` and playback from the `=dv` stream.
  mediaType?: string | null;
  // Google Photos transcode state; anything other than "READY" (or null for photos)
  // means the `=dv` stream 404s, so we show the still poster instead.
  videoStatus?: string | null;
}

export interface StoryPlaylistItem {
  key: string;
  label: string;
  slides: StorySlide[];
}

interface StoryViewerProps {
  items: StoryPlaylistItem[];
  startIndex: number;
  onClose: () => void;
  onView: (key: string) => void;
}

const StoryViewer: React.FC<StoryViewerProps> = ({ items, startIndex, onClose, onView }) => {
  const [circleIndex, setCircleIndex] = useState(startIndex);
  const [slideIndex, setSlideIndex] = useState(0);
  const [videoFailed, setVideoFailed] = useState(false);
  const [stillLoaded, setStillLoaded] = useState(false);
  const [paused, setPaused] = useState(false);
  const seenRef = useRef<Set<string>>(new Set());
  const videoRef = useRef<HTMLVideoElement>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressedRef = useRef(false);

  useEffect(() => {
    setVideoFailed(false);
    setStillLoaded(false);
    setPaused(false);
  }, [circleIndex, slideIndex]);

  const clearLongPressTimer = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  useEffect(() => clearLongPressTimer, []);

  // Long press (Instagram-style): hold to pause the progress bar + video, release to resume.
  const handlePressStart = () => {
    longPressedRef.current = false;
    clearLongPressTimer();
    longPressTimerRef.current = window.setTimeout(() => {
      longPressedRef.current = true;
      setPaused(true);
    }, 250);
  };

  const handlePressEnd = () => {
    clearLongPressTimer();
    setPaused(false);
  };

  // Consume the click that follows a long press so it doesn't also navigate.
  const handleNavClick = (navigate: () => void) => {
    if (longPressedRef.current) {
      longPressedRef.current = false;
      return;
    }
    navigate();
  };

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (paused) {
      video.pause();
    } else {
      void video.play().catch(() => {});
    }
  }, [paused, circleIndex, slideIndex]);

  const currentItem = items[circleIndex];

  useEffect(() => {
    if (!currentItem) {
      onClose();
      return;
    }
    if (!seenRef.current.has(currentItem.key)) {
      seenRef.current.add(currentItem.key);
      onView(currentItem.key);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [circleIndex]);

  const goToNext = () => {
    if (!currentItem) return;
    if (slideIndex + 1 < currentItem.slides.length) {
      setSlideIndex(slideIndex + 1);
      return;
    }
    if (circleIndex + 1 < items.length) {
      setCircleIndex(circleIndex + 1);
      setSlideIndex(0);
      return;
    }
    onClose();
  };

  const goToPrev = () => {
    if (slideIndex > 0) {
      setSlideIndex(slideIndex - 1);
      return;
    }
    if (circleIndex > 0) {
      const prevItem = items[circleIndex - 1];
      setCircleIndex(circleIndex - 1);
      setSlideIndex(Math.max(0, prevItem.slides.length - 1));
    }
  };

  if (!currentItem || currentItem.slides.length === 0) {
    return null;
  }

  const slide = currentItem.slides[slideIndex];
  const isVideoSlide = slide.mediaType?.startsWith("video/") ?? false;
  // A still poster stands in while Google is still transcoding, or if playback fails.
  const showVideo = isVideoSlide && !videoFailed && slide.videoStatus !== "PROCESSING";
  const slideDurationMs = showVideo ? VIDEO_SLIDE_DURATION_MS : SLIDE_DURATION_MS;

  // Google Photos baseUrls need `=dv` (stream) / `=w1080` (still) suffixes; a plain
  // file URL (e.g. /wedding-event-app/timeline-stories/1.MOV) is used as-is with no poster.
  const isGooglePhotos = slide.url.includes("googleusercontent.com");
  const videoSrc = isGooglePhotos ? `${slide.url}=dv` : slide.url;
  const posterSrc = isGooglePhotos ? `${slide.url}=w1080` : undefined;
  const stillSrc = isVideoSlide && isGooglePhotos ? `${slide.url}=w1080` : slide.url;

  return (
    <div
      className="fixed inset-0 z-50 bg-black flex items-center justify-center select-none"
      style={{ WebkitTouchCallout: "none", WebkitUserSelect: "none" }}
      onPointerDown={handlePressStart}
      onPointerUp={handlePressEnd}
      onPointerCancel={handlePressEnd}
      onPointerLeave={handlePressEnd}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="relative w-full h-full max-w-lg mx-auto">
        {showVideo ? (
          <video
            key={`${currentItem.key}-${slideIndex}`}
            ref={videoRef}
            src={videoSrc}
            poster={posterSrc}
            className="w-full h-full object-cover"
            autoPlay
            muted
            loop
            playsInline
            onError={() => setVideoFailed(true)}
          />
        ) : isVideoSlide && !isGooglePhotos && videoFailed ? (
          <div className="w-full h-full bg-black" />
        ) : (
          <>
            {!stillLoaded && <div className="absolute inset-0 shimmer" />}
            <img
              key={`${currentItem.key}-${slideIndex}`}
              src={stillSrc}
              alt={currentItem.label}
              ref={(el) => {
                if (el?.complete && el.naturalWidth > 0) setStillLoaded(true);
              }}
              onLoad={() => setStillLoaded(true)}
              onError={() => setStillLoaded(true)}
              className={`w-full h-full object-cover transition-opacity duration-300 ${
                stillLoaded ? "opacity-100" : "opacity-0"
              }`}
            />
          </>
        )}

        <div className="absolute top-0 left-0 right-0 h-24 bg-gradient-to-b from-black/50 to-transparent pointer-events-none" />

        <div className="absolute top-0 left-0 right-0 flex gap-1 p-2 pt-3 z-10">
          {currentItem.slides.map((_, i) => (
            <div key={i} className="flex-1 h-[3px] rounded-full bg-white/30 overflow-hidden">
              {i < slideIndex && <div className="h-full w-full bg-white" />}
              {i === slideIndex && (
                <div
                  key={`${currentItem.key}-${slideIndex}`}
                  className="h-full bg-white animate-[story-progress_linear_forwards]"
                  style={{
                    animationDuration: `${slideDurationMs}ms`,
                    animationPlayState: paused ? "paused" : "running",
                  }}
                  onAnimationEnd={goToNext}
                />
              )}
            </div>
          ))}
        </div>

        <div className="absolute top-6 left-3 right-3 flex items-center justify-between z-10">
          <span className="text-white text-sm font-medium drop-shadow">{currentItem.label}</span>
          <button type="button" onClick={onClose} aria-label="Close" className="text-white p-1">
            <X size={24} />
          </button>
        </div>

        {slide.caption && (
          <div className="absolute bottom-8 left-3 right-3 text-center z-10">
            <span className="text-white text-sm font-medium drop-shadow bg-black/30 rounded-full px-3 py-1">
              {slide.caption}
            </span>
          </div>
        )}

        <button
          type="button"
          aria-label="Previous"
          className="absolute left-0 top-0 h-full w-1/3"
          onClick={() => handleNavClick(goToPrev)}
        />
        <button
          type="button"
          aria-label="Next"
          className="absolute right-0 top-0 h-full w-1/3"
          onClick={() => handleNavClick(goToNext)}
        />
      </div>

      <style>{`
        @keyframes story-progress {
          from { width: 0%; }
          to { width: 100%; }
        }
      `}</style>
    </div>
  );
};

export default StoryViewer;
