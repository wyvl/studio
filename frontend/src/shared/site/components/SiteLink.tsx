import type { AnchorHTMLAttributes, MouseEvent, ReactNode } from "react";
import { isInAppHref, navigate } from "../navigation";
import type { AppPath, SitePath } from "../routes";

export type LinkHref =
  | SitePath
  | AppPath
  | `https://${string}`
  | `tel:${string}`
  | `mailto:${string}`;

// Shared by Text and IconText: isLink requires href, and href without isLink is a type error.
export type TextLinkProps =
  | { isLink?: false; href?: never; external?: never; data?: never }
  | { isLink: true; href: LinkHref; external?: boolean; data?: DataAttrs };   // external → new tab; data → data-* on the <a>

export type DataAttrs = Record<`data-${string}`, string>;

type SiteLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & { href: string };

// A real <a href> that navigates in the same tab on a plain left-click to a site route.
// Modifier clicks, middle-click and targeted links fall through to the browser.
export default function SiteLink({ href, onClick, target, ...rest }: SiteLinkProps) {
  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || target || e.button !== 0) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const path = isInAppHref(href);
    if (!path) return;
    e.preventDefault();
    navigate(path);
  };
  return <a href={href} target={target} onClick={handleClick} {...rest} />;
}

type LinkTargetProps = {
  href: LinkHref;
  external?: boolean;
  className?: string;
  data?: DataAttrs;
  children: ReactNode;
};

// The one place that decides how a link opens: external → new tab; everything else → SiteLink,
// which navigates in-app only for site routes (tel:, mailto:, other origins behave natively).
export function LinkTarget({ href, external, className, data, children }: LinkTargetProps) {
  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener" className={className} {...data}>
        {children}
      </a>
    );
  }
  return (
    <SiteLink href={href} className={className} {...data}>
      {children}
    </SiteLink>
  );
}
