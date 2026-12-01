import Icon from "./Icon";
import type { IconName } from "./icons";
import { cx } from "../utils/cx";
import { LinkTarget, type TextLinkProps } from "./SiteLink";
import Text from "./Text";

export type IconTextVariant = "nav" | "contact";

type IconTextOwnProps = {
  variant: IconTextVariant;
  icon: IconName;
  caption?: string;            // contact only: small label above the text ("Portfolio")
  className?: string;          // layout only (contact rows: absolute top-[…])
  children: string;
};

export type IconTextProps = IconTextOwnProps & TextLinkProps;

// was .topbar a — icon before the label; the label's underline draws in from the left on hover
const NAV =
  "group inline-flex h-[38px] items-center gap-2 px-3 text-[14px] font-medium tracking-[0.01em] text-[rgba(36,39,50,.87)] no-underline transition-colors duration-300 ease-[ease] hover:text-[#0088FF] focus-visible:text-[#0088FF] focus-visible:outline-none max-desk:gap-1.5 max-desk:px-2.5 max-desk:text-[10px] max-desk:font-extrabold";
const NAV_LABEL =
  "relative py-0.5 after:absolute after:inset-x-0 after:-bottom-px after:h-[1.5px] after:origin-right after:scale-x-0 after:bg-current after:transition-transform after:duration-[350ms] after:ease-[cubic-bezier(.65,0,.35,1)] after:content-[''] group-hover:after:origin-left group-hover:after:scale-x-100 group-focus-visible:after:origin-left group-focus-visible:after:scale-x-100";

// was .contact li — label then the gradient-ring icon, right-aligned to the timeline;
// on phones the icon moves first and sits on the timeline
const CONTACT_ROW =
  "absolute left-0 flex w-[274.5px] -translate-y-1/2 items-center justify-end phone:static phone:-ml-[33px] phone:w-auto phone:translate-none phone:flex-row-reverse phone:justify-end";
const CONTACT_LABEL = "mr-[7px] whitespace-nowrap phone:mr-0 phone:ml-3 phone:whitespace-normal phone:[overflow-wrap:anywhere]";
const CONTACT_STACK = "flex flex-col items-end leading-[10.5px] phone:items-start phone:leading-[17px]";
const CONTACT_LINK = "transition-colors duration-300 ease-[ease] hover:text-hover";

export default function IconText(props: IconTextProps) {
  const { variant, icon, caption, className, children } = props;

  if (variant === "nav") {
    const label = (
      <>
        <Icon name={icon} size="nav" />
        <span className={NAV_LABEL}>{children}</span>
      </>
    );
    return props.isLink ? (
      <LinkTarget href={props.href} external={props.external} className={cx(NAV, className)}>{label}</LinkTarget>
    ) : (
      <span className={cx(NAV, className)}>{label}</span>
    );
  }

  const text = props.isLink ? (
    <LinkTarget href={props.href} external={props.external} className={CONTACT_LINK}>{children}</LinkTarget>
  ) : (
    children
  );
  return (
    <Text variant="contact" as="li" className={cx(CONTACT_ROW, className)}>
      {caption ? (
        <span className={cx(CONTACT_LABEL, CONTACT_STACK)}>
          <Text variant="contactCaption">{caption}</Text>
          {text}
        </span>
      ) : (
        <span className={CONTACT_LABEL}>{text}</span>
      )}
      <Icon name={icon} hasCircle />
    </Text>
  );
}
