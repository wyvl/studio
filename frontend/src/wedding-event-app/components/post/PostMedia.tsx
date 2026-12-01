import { useState } from "react";
import { FEED_STILL, mediaUrl } from "../../utils/mediaCache";
import FeedVideo from "./FeedVideo";

interface PostMediaProps {
  mediaItemId?: string | null;
  baseUrl: string | null;
  mediaType?: string | null;
  videoStatus?: string | null;
  // Set when the post is an unposted draft: the local preview to show instead.
  draft?: { previewUrl: string; isVideo?: boolean };
  onDoubleClick?: () => void;
}

// The post's photo or video: a feed still (through the media cache), an autoplaying
// video, or a draft's local preview, each with a shimmer placeholder until it's ready.
const PostMedia: React.FC<PostMediaProps> = ({ mediaItemId, baseUrl, mediaType, videoStatus, draft, onDoubleClick }) => {
  const [previewError, setPreviewError] = useState(false);
  // The feed still hasn't decoded yet — show an animated placeholder until it has.
  const [photoReady, setPhotoReady] = useState(false);

  const isDraft = !!draft;
  const isVideo = !isDraft && !!baseUrl && !!mediaType?.startsWith("video/");
  // Non-draft photos load through the media-cache service worker (served from
  // Cache Storage on a hit, no request to Google); a draft uses its local URL.
  const imageSrc = isDraft ? draft.previewUrl : mediaUrl(mediaItemId, baseUrl, FEED_STILL);

  if (isDraft && draft.isVideo && imageSrc) {
    return (
      <video src={imageSrc} controls playsInline preload="metadata" className="w-full h-auto select-none bg-black" />
    );
  }
  if (isVideo && baseUrl) {
    return (
      <FeedVideo
        mediaItemId={mediaItemId}
        baseUrl={baseUrl}
        processing={videoStatus != null && videoStatus !== "READY"}
      />
    );
  }
  if (imageSrc && !(isDraft && previewError)) {
    return (
      <div className={`relative w-full ${photoReady ? "" : "aspect-square"}`}>
        {!photoReady && <div className="absolute inset-0 shimmer" />}
        <img
          src={imageSrc}
          alt="Wedding moment"
          loading="lazy"
          draggable={false}
          ref={(el) => {
            if (el?.complete && el.naturalWidth > 0) setPhotoReady(true);
          }}
          onLoad={() => setPhotoReady(true)}
          onDoubleClick={onDoubleClick}
          onError={isDraft ? () => setPreviewError(true) : () => setPhotoReady(true)}
          className={`w-full h-auto select-none [-webkit-user-drag:none] transition-opacity duration-300 ${
            photoReady ? "opacity-100" : "opacity-0"
          }`}
        />
      </div>
    );
  }
  if (isDraft && previewError) {
    return (
      <div className="w-full aspect-square bg-gray-100 flex flex-col items-center justify-center gap-1 text-gray-400 text-xs px-4 text-center">
        <span>Preview not supported for this format.</span>
        <span>The photo will still upload and display normally.</span>
      </div>
    );
  }
  return (
    <div className="w-full aspect-square bg-gray-100 flex items-center justify-center text-gray-300 text-xs">
      Photo unavailable
    </div>
  );
};

export default PostMedia;
