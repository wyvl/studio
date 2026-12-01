import type { CSSProperties } from "react";
import { cx } from "../utils/cx";
import { revealAttrs, type Reveal } from "../utils/reveal";

export type PillVariant = "projectChip" | "skillTag";

export type PillProps = { variant: PillVariant; children: string };

export type PillListProps = {
  variant: PillVariant;
  items: readonly string[];
  className?: string;          // layout only (absolute left/top/width for project chips)
  style?: CSSProperties;
  reveal?: Reveal;
};

const PILL = {
  // was .chips li (+ max-width:1023px)
  projectChip: "h-[22px] whitespace-nowrap rounded-md bg-chip px-2 text-[12px] leading-[22px] tracking-[0.01em] text-chip-ink max-desk:h-[19px] max-desk:px-[7px] max-desk:text-[10.5px] max-desk:leading-[19px]",
  // was .tags span (+ max-width:760px)
  skillTag: "whitespace-nowrap rounded-[4px] bg-chip px-[3px] text-[9.5px] leading-[13.6px] tracking-[0.1px] text-chip-ink phone:rounded-[12px] phone:px-[9px] phone:text-[12.5px] phone:leading-[23px]",
} as const satisfies Record<PillVariant, string>;

const LIST = {
  // was .chips
  projectChip: "flex flex-wrap justify-end gap-2.5 max-desk:justify-start max-desk:gap-1.5",
  // was .tags
  skillTag: "flex flex-wrap gap-x-[3.6px] gap-y-[2.8px] phone:gap-1.5",
} as const satisfies Record<PillVariant, string>;

export function Pill({ variant, children }: PillProps) {
  const Tag = variant === "projectChip" ? "li" : "span";
  return <Tag className={PILL[variant]}>{children}</Tag>;
}

export default function PillList({ variant, items, className, style, reveal }: PillListProps) {
  const Tag = variant === "projectChip" ? "ul" : "div";
  const r = revealAttrs(reveal);
  return (
    <Tag className={cx(LIST[variant], r.className, className)} style={{ ...r.style, ...style }} data-reveal={r["data-reveal"]}>
      {items.map((item) => (
        <Pill key={item} variant={variant}>{item}</Pill>
      ))}
    </Tag>
  );
}
