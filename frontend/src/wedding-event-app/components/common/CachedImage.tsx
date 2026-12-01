import { useState } from "react";
import { mediaUrl } from "../../utils/mediaCache";

interface CachedImageProps
  extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, "src"> {
  mediaItemId?: string | null;
  baseUrl?: string | null;
  /** Google Photos size/format suffix, e.g. FEED_STILL / GALLERY_THUMB / "=w200". */
  suffix?: string;
  /**
   * Explicit source, used instead of the Google Photos trio above (e.g. a local
   * object-URL preview while a photo is being edited).
   */
  src?: string;
  /**
   * Classes for the wrapper element. The wrapper is what gets sized/positioned in
   * the layout (the shimmer placeholder fills it via `absolute inset-0`), so put
   * width / height / aspect-ratio / rounding here rather than on `className`.
   */
  wrapperClassName?: string;
}

/**
 * An <img> for a Google Photos still, routed through the media cache, that shows
 * an animated shimmer placeholder until the image has decoded. Sizing lives on
 * the wrapper (`wrapperClassName` + whatever the parent imposes); `className`
 * styles the <img> itself (usually `w-full h-full object-cover`).
 */
const CachedImage: React.FC<CachedImageProps> = ({
  mediaItemId,
  baseUrl,
  suffix,
  src,
  wrapperClassName = "",
  className = "",
  onLoad,
  onError,
  ...imgProps
}) => {
  const [ready, setReady] = useState(false);
  const resolvedSrc =
    src ?? (suffix ? mediaUrl(mediaItemId, baseUrl, suffix) ?? undefined : undefined);

  return (
    <div className={`relative overflow-hidden ${wrapperClassName}`}>
      {!ready && <div className="absolute inset-0 shimmer" />}
      <img
        {...imgProps}
        src={resolvedSrc}
        ref={(el) => {
          // Served instantly from Cache Storage: onLoad may have already fired.
          if (el?.complete && el.naturalWidth > 0) setReady(true);
        }}
        onLoad={(e) => {
          setReady(true);
          onLoad?.(e);
        }}
        onError={(e) => {
          setReady(true);
          onError?.(e);
        }}
        className={`${className} transition-opacity duration-300 ${
          ready ? "opacity-100" : "opacity-0"
        }`}
      />
    </div>
  );
};

export default CachedImage;
