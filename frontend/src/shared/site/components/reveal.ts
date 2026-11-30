import type { CSSProperties } from "react";

// Reveal-on-scroll contract shared by Text, PillList, Image and GradientBlob.
// The rv* classes are defined in src/shared/site/site.css; useReveal adds `in`.
export type Reveal = {
  scope: "section" | "self";   // "section": revealed with its section (on phones, on its own); "self": own observer
  fade?: boolean;              // slide in from the left instead of up
  delay?: number;              // ms
};

export type RevealAttrs = {
  className?: string;
  "data-reveal"?: "item" | "self";
  style?: CSSProperties;
};

export function revealAttrs(reveal?: Reveal, extraClass?: string): RevealAttrs {
  if (!reveal) return {};
  const classes = ["rv", reveal.scope === "self" && "rv-self", reveal.fade && "rv-fade", extraClass].filter(Boolean);
  return {
    className: classes.join(" "),
    "data-reveal": reveal.scope === "self" ? "self" : "item",
    style: reveal.delay === undefined ? undefined : ({ "--d": `${reveal.delay}ms` } as CSSProperties),
  };
}

export type CSSVars = CSSProperties & Record<`--${string}`, string | number>;
