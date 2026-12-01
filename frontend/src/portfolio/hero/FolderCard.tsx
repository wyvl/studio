import Image from "../../shared/site/components/Image";
import useHeroSettled from "../hooks/useHeroSettled";
import Screenshot from "../components/Screenshot";
import { IPHONE_FRAME, PHONE_SHADOW, type FolderCard as Card } from "../data/folder";

const pct = (v: number, of: number) => `${(v / of) * 100}%`;

// One folder card, unrotated, filling its parent box (cardBox() in Figma px). The caller rotates and moves it: the
// travelling copy in FolderAssembly and the landed link in BeliefCards draw the same element, so the hand-off between
// them is pixel-identical (docs/designs/2026-11-29-portfolio-folder-spill-belief-links-satellites.md). Filters run in
// the element's local space, so a shadow under a rotated parent matches the old rotated element exactly.
// The cards sit below the hero, so they render only once the hero is on screen and their images load lazily (well
// ahead of the scroll that reveals them): they don't compete with the hero's first screen (PageSpeed: LCP).
export default function FolderCard({ card: c }: { card: Card }) {
  // nothing (no image requests) until the hero is on screen: the cards are below it, revealed by scrolling
  const settled = useHeroSettled();
  if (!settled) return null;
  if (c.frame === "phone") {
    // the box is the iPhone frame's box; the screenshot fills its screen and the shadow follows the outline
    const f = IPHONE_FRAME;
    return (
      <div className="absolute inset-0" style={{ filter: PHONE_SHADOW[c.id] }}>
        <Screenshot
          frame="phone"
          shadow={false}
          src={c.src}
          alt=""
          width={c.width ?? Math.round(c.w)}
          height={c.height ?? Math.round(c.h)}
          crop={c.crop}
          loading="lazy"
          decoding="async"
          className="absolute"
          style={{ left: pct(f.screen.x, f.w), top: pct(f.screen.y, f.h), width: pct(f.screen.w, f.w) }}
        />
      </div>
    );
  }
  if (c.frame === "web-light") {
    // the box is the screenshot; the light browser window hangs outside it, with the Figma card shadow on the whole window
    return (
      <div className="absolute inset-x-0 top-0" style={{ filter: c.shadow ?? undefined }}>
        <Screenshot
          frame="web-light"
          shadow={false}
          src={c.src}
          alt=""
          url={c.url}
          width={c.width ?? Math.round(c.w)}
          height={c.height ?? Math.round(c.h)}
          loading="lazy"
          decoding="async"
          className="w-full"
        />
      </div>
    );
  }
  return (
    <Image
      variant="card"
      src={c.src}
      alt=""
      width={Math.round(c.w)}
      height={Math.round(c.h)}
      loading="lazy"
      decoding="async"
      className="absolute inset-0 size-full"
      style={{ borderRadius: c.radius, boxShadow: c.shadow ?? undefined, objectFit: "cover" }}
    />
  );
}
