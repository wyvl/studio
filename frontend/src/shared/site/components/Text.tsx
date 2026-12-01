import type { CSSProperties, ReactNode } from "react";
import { cx } from "../utils/cx";
import { revealAttrs, type Reveal } from "../utils/reveal";
import { LinkTarget, type TextLinkProps } from "./SiteLink";

export type PortfolioTextVariant =
  | "hello" | "heroName" | "heroTagline" | "heroLede"
  | "beliefIntro" | "belief"
  | "projectTitle" | "projectBody" | "projectRole" | "projectLabel" | "inlineLink"
  | "footer";

export type ResumeTextVariant =
  | "resumeName" | "resumeTagline" | "resumeHeadline" | "summary"
  | "contact" | "contactCaption"
  | "sectionHeading" | "skillLabel"
  | "entryTitle" | "entryOrg" | "entryDate"
  | "eduMajor" | "demosHeading" | "demoLink" | "refContact" | "refLabel" | "resumeLink"
  | "pageNumber";

export type TextVariant = PortfolioTextVariant | ResumeTextVariant;

type TextTag = "p" | "h1" | "h2" | "span" | "small" | "div" | "li" | "footer";

type VariantSpec = { tag: TextTag; site: "portfolio" | "resume"; className: string };

// Appearance only. Layout (position, margins, width) comes from the caller's className.
const VARIANTS = {
  // was .hero__hello
  hello: { tag: "p", site: "portfolio", className: "text-[28px] leading-[1.2]" },
  // was .hero__name (+ b) and its max-width:1023px override
  heroName: { tag: "h1", site: "portfolio", className: "text-[40px] leading-[1.2] font-light tracking-[0.22em] [&_b]:font-bold max-desk:text-[32px] max-desk:tracking-[0.16em]" },
  // was .hero__tagline and .hero__tagline--m on phones
  heroTagline: { tag: "p", site: "portfolio", className: "text-[length:clamp(30px,3.4vw,40px)] leading-[1.2] font-bold text-white [text-shadow:0_1px_20px_rgba(90,110,220,.25)] max-desk:text-[length:min(24px,6.2vw)] max-desk:whitespace-nowrap max-desk:text-left max-desk:[&_br]:hidden" },
  // was .hero__lede
  heroLede: { tag: "p", site: "portfolio", className: "text-[15px] leading-[1.25] text-muted" },
  // was .belief__text small
  beliefIntro: { tag: "small", site: "portfolio", className: "block text-[14px] leading-[1.25] text-muted" },
  // was .belief__text p / b
  belief: { tag: "p", site: "portfolio", className: "text-[19px] leading-[1.25] [&_b]:font-semibold [&_b]:text-ink max-desk:text-[15.5px]" },
  // was .desc h2
  projectTitle: { tag: "h2", site: "portfolio", className: "text-[24px] leading-[29px] font-semibold tracking-[0.01em] text-ink max-desk:text-[18.5px] max-desk:leading-6" },
  // was .desc p / .desc b / .desc p br / .desc p b + br
  projectBody: { tag: "p", site: "portfolio", className: "[&_b]:font-semibold [&_b]:text-ink max-desk:[&_br]:hidden max-desk:[&_b+br]:inline" },
  // was .desc .role / .role strong
  projectRole: { tag: "p", site: "portfolio", className: "text-muted [&_strong]:font-normal [&_strong]:text-ink-soft max-desk:text-[12.5px] max-desk:leading-[17px]" },
  // was .label
  projectLabel: { tag: "p", site: "portfolio", className: "text-[32px] leading-[39px] font-bold tracking-[0.01em] uppercase text-label max-desk:text-[length:5.6cqw] max-desk:leading-[1.2] max-desk:[&_br]:hidden" },
  // was a bare <a> inside .role
  // the live-demo links: lighten to 80% on hover
  inlineLink: { tag: "span", site: "portfolio", className: "transition-opacity duration-200 hover:opacity-80" },
  // was footer
  footer: { tag: "footer", site: "portfolio", className: "text-center text-[13px] text-muted" },

  // was .name / .name b
  resumeName: { tag: "h1", site: "resume", className: "text-[33px] leading-[46px] font-light tracking-[0.22em] text-ink whitespace-nowrap [&_b]:font-bold [&_b]:text-ink [&_b]:mr-[.32em] phone:text-[34px] phone:leading-[44px] phone:whitespace-normal phone:[&_b]:mr-2.5" },
  // was .tagline
  resumeTagline: { tag: "p", site: "resume", className: "text-[21px] leading-[25px] font-bold tracking-[0.01em] text-white [text-shadow:0_1px_14px_rgba(90,110,220,.3)]" },
  // one-line role headline above the summary
  resumeHeadline: { tag: "p", site: "resume", className: "text-[12.6px] leading-[18.25px] font-semibold tracking-[0.5px] text-ink phone:text-[15px] phone:leading-[22px]" },
  // was .summary / .summary p + p / .summary br
  summary: { tag: "div", site: "resume", className: "text-[11.35px] leading-[18.25px] tracking-[0.3px] [&_b]:font-semibold [&_b]:text-ink [&_p+p]:mt-[18.25px] phone:text-[14px] phone:leading-[22.5px] phone:tracking-[0.15px] phone:[&_br]:hidden phone:[&_p+p]:mt-3.5" },
  // was .contact li
  contact: { tag: "span", site: "resume", className: "text-[9.6px] tracking-[0.9px] text-ink-soft phone:text-[13px] phone:tracking-[0.3px]" },
  // was .contact li .stack small
  contactCaption: { tag: "small", site: "resume", className: "text-[8.8px] tracking-[0.9px] text-muted phone:text-[11px] phone:tracking-[0.6px]" },
  // was .sec-head h2
  sectionHeading: { tag: "h2", site: "resume", className: "text-[22px] leading-[28px] font-bold tracking-[0.06em] uppercase text-ink whitespace-nowrap phone:text-[24px] phone:leading-[30px] phone:whitespace-normal" },
  // was .skill-row .label
  skillLabel: { tag: "div", site: "resume", className: "text-[10.6px] leading-[13.6px] tracking-[0.35px] text-ink-soft whitespace-nowrap phone:text-[13px] phone:leading-[18px] phone:font-semibold phone:whitespace-normal" },
  // was .entry .title
  entryTitle: { tag: "div", site: "resume", className: "text-[12.6px] leading-[18.5px] font-medium tracking-[0.4px] text-ink whitespace-nowrap phone:text-[16px] phone:leading-[22px] phone:whitespace-normal" },
  // was .entry .org
  entryOrg: { tag: "div", site: "resume", className: "text-[10.6px] leading-[18.5px] tracking-[0.7px] text-ink-soft whitespace-nowrap phone:text-[13.5px] phone:leading-[20px] phone:whitespace-normal" },
  // was .entry .date
  entryDate: { tag: "div", site: "resume", className: "text-[9.6px] leading-[21px] tracking-[0.9px] text-muted whitespace-nowrap phone:text-[12.5px] phone:leading-[20px]" },
  // was .edu-major
  eduMajor: { tag: "p", site: "resume", className: "text-[10.6px] leading-[18.5px] tracking-[0.4px] text-ink-soft phone:text-[13.5px] phone:leading-[21px]" },
  // was .demos
  demosHeading: { tag: "div", site: "resume", className: "text-[9.6px] leading-[14px] font-semibold tracking-[0.6px] text-ink phone:text-[12.5px] phone:leading-[18px]" },
  // was .demo-link
  demoLink: { tag: "span", site: "resume", className: "block text-[9.6px] leading-[17px] tracking-[0.5px] text-link underline underline-offset-2 decoration-[0.75px] phone:text-[13px] phone:leading-[22px]" },
  // was .ref-contact li
  refContact: { tag: "li", site: "resume", className: "text-[10.6px] leading-[18.5px] tracking-[0.5px] text-ink-soft phone:text-[13.5px] phone:leading-[22px] phone:tracking-[0.15px]" },
  // was .ref-contact li small
  refLabel: { tag: "small", site: "resume", className: "inline-block w-[42px] text-[9.6px] tracking-[0.9px] text-muted phone:w-[52px] phone:text-[12px]" },
  // was a bare <a> inside .ref-contact li
  resumeLink: { tag: "span", site: "resume", className: "" },
  // was .pnum (position stays at the call site)
  pageNumber: { tag: "span", site: "resume", className: "size-[19px] rounded-full bg-[#c4c4c6] text-center text-[12.5px] leading-[19px] font-light text-white" },
} as const satisfies Record<TextVariant, VariantSpec>;

// Link looks: portfolio links are blue and underlined (the browser default the old page kept);
// resume links inherit their text color and turn blue on hover.
const LINK_LOOK = {
  portfolio: "text-link underline",
  resume: "transition-colors duration-300 ease-[ease] hover:text-hover",
} as const;

type TextOwnProps = {
  variant: TextVariant;
  as?: TextTag;                 // override the variant's default tag (ignored when isLink)
  className?: string;           // layout-only classes from the caller
  style?: CSSProperties;
  reveal?: Reveal;
  "aria-hidden"?: boolean;
  children: ReactNode;
};

export type TextProps = TextOwnProps & TextLinkProps;

export default function Text(props: TextProps) {
  const { variant, as, className, style, reveal, children } = props;
  const spec: VariantSpec = VARIANTS[variant];
  const r = revealAttrs(reveal);

  if (props.isLink) {
    return (
      <LinkTarget
        href={props.href}
        external={props.external}
        data={props.data}
        className={cx(spec.className, LINK_LOOK[spec.site], r.className, className)}
      >
        {children}
      </LinkTarget>
    );
  }

  const Tag = as ?? spec.tag;
  return (
    <Tag
      className={cx(spec.className, r.className, className) || undefined}
      style={{ ...r.style, ...style }}
      data-reveal={r["data-reveal"]}
      aria-hidden={props["aria-hidden"]}
    >
      {children}
    </Tag>
  );
}
