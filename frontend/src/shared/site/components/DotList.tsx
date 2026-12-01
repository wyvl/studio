import type { CSSProperties, ReactNode } from "react";
import { cx } from "../utils/cx";

// style: one-off per-item override (the source has exactly one, on the EONIQ entry).
export type DotListItem = ReactNode | { content: ReactNode; style: CSSProperties };

export type DotListProps =
  | { variant: "default" | "single"; loose?: boolean; items: readonly DotListItem[]; className?: string }
  | { variant: "edu"; loose?: never; items: readonly DotListItem[]; className?: string };

// The content half of DotListProps (what the resume data stores); distributes over the union.
export type DotListContent = DotListProps extends infer P ? (P extends unknown ? Omit<P, "className"> : never) : never;

// was ul.bullets li + li::before. Each combination below spells out its final values so no two
// classes on an item compete for the same property. The phone overrides are !important in the
// source (and beat the per-item inline style), so they are here too.
const COMMON =
  "relative tracking-[0.3px] [&_b]:font-semibold [&_b]:text-ink " +
  "before:absolute before:size-[3px] before:rounded-full before:bg-blob-purple before:content-[''] " +
  "phone:pl-[15px]! phone:text-[13.5px]! phone:leading-[21px]! phone:tracking-[0.15px]! phone:before:top-[8.5px]! phone:before:size-1!";

const ITEM = {
  // ul.bullets li / ul.bullets li + li
  default: "pl-[9.5px] text-[10.38px] leading-[15.7px] before:top-[6.6px] before:left-0 [li+&]:mt-1 phone:[li+&]:mt-2!",
  // ul.bullets.loose li + li
  loose: "pl-[9.5px] text-[10.38px] leading-[15.7px] before:top-[6.6px] before:left-0 [li+&]:mt-[6.6px] phone:[li+&]:mt-2!",
  // ul.bullets.single (beats .loose on spacing in the source)
  single: "pl-[9.5px] text-[10.38px] leading-[19.7px] before:top-[8.6px] before:left-0 [li+&]:mt-0 phone:[li+&]:mt-2!",
  // ul.bullets.edu
  edu: "pl-4 text-[10.5px] leading-[17px] before:top-[7.2px] before:left-px [li+&]:mt-0 phone:before:left-0! phone:[li+&]:mt-0.5!",
} as const;

function isStyled(item: DotListItem): item is { content: ReactNode; style: CSSProperties } {
  return typeof item === "object" && item !== null && "content" in item && "style" in item;
}

export default function DotList({ variant, loose, items, className }: DotListProps) {
  const li = cx(COMMON, ITEM[variant === "default" && loose ? "loose" : variant]);
  return (
    <ul className={className}>
      {items.map((item, i) =>
        isStyled(item) ? (
          <li key={i} className={li} style={item.style}>{item.content}</li>
        ) : (
          <li key={i} className={li}>{item}</li>
        ),
      )}
    </ul>
  );
}
