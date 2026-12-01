import type { CSSProperties } from "react";
import { cx } from "../utils/cx";
import { revealAttrs, type Reveal } from "../utils/reveal";

// Local portfolio/resume images only — never a Google Photos baseUrl (those go through mediaUrl()).
export type SiteImageSrc = `/${"portfolio" | "resume"}/images/${string}.${"png" | "webp"}`;

export type ImageVariant = "shot" | "card";

export type ImageProps = {
  variant: ImageVariant;
  src: SiteImageSrc | undefined;   // undefined: nothing is requested yet (the caller is holding the load back)
  alt: string;
  width: number;
  height: number;
  className?: string;          // layout only
  style?: CSSProperties;
  reveal?: Reveal;
  loading?: "eager" | "lazy";
  decoding?: "sync" | "async" | "auto";
};

const VARIANTS = {
  // was .shot (max-w-none undoes preflight's img max-width)
  shot: "block h-auto max-w-none",
  // the intro → portfolio folder cards (FolderAssembly): sized and placed by style
  card: "block max-w-none select-none",
} as const satisfies Record<ImageVariant, string>;

export default function Image({ variant, src, alt, width, height, className, style, reveal, loading, decoding }: ImageProps) {
  const r = revealAttrs(reveal, "rv-shot");
  return (
    <img
      className={cx(VARIANTS[variant], r.className, className)}
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading={loading}
      decoding={decoding}
      style={{ ...r.style, ...style }}
      data-reveal={r["data-reveal"]}
    />
  );
}
