import type { CSSProperties } from "react";
import { cx } from "../utils/cx";
import type { Reveal } from "../utils/reveal";
import type { SiteImageSrc } from "./Image";

export type BlobTone = "hero" | "teal";

type BlobBase = {
  tone: BlobTone;
  className?: string;          // layout only: position + size (they differ per placement)
  style?: CSSProperties;       // data-driven left/top
};

export type GradientBlobProps =
  | (BlobBase & { kind: "css"; reveal?: Reveal })     // portfolio: CSS radial gradients, animated in
  | (BlobBase & { kind: "image"; reveal?: never });   // resume: PNG — Safari prints CSS gradients as black discs

const BLOB_SRC = {
  hero: "/resume/images/resume-blob-hero.webp",
  teal: "/resume/images/resume-blob-teal.webp",
} as const satisfies Record<BlobTone, SiteImageSrc>;

export default function GradientBlob(props: GradientBlobProps) {
  const { tone, className, style } = props;
  if (props.kind === "image") {
    return (
      <img
        className={cx("pointer-events-none absolute max-w-none", className)}
        style={style}
        src={BLOB_SRC[tone]}
        alt=""
        aria-hidden="true"
      />
    );
  }
  // blob-css / blob-hero / blob-teal / rv-blob are defined in src/shared/site/site.css
  const reveal = props.reveal;
  return (
    <div
      className={cx("blob-css", tone === "hero" ? "blob-hero" : "blob-teal", reveal && "rv-blob", reveal?.scope === "self" && "rv-self", className)}
      style={style}
      data-reveal={reveal ? (reveal.scope === "self" ? "self" : "item") : undefined}
      aria-hidden="true"
    />
  );
}
