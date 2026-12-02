// The text below the orbit game in the portfolio's footer (OrbitGame.tsx): contact links, credits for
// third-party assets (mirrors README.md "Third-party assets") and the analytics notice.
import { GITHUB_URL, LINKEDIN_URL } from "./dock";

// /#credit and /design#credit scroll here (useHashScroll in PortfolioTop)
export const CREDIT_ID = "credit";

export type FooterLink = { label: string; href: `https://${string}` | `mailto:${string}` };

export const CONTACT_LINKS: readonly FooterLink[] = [
  { label: "Email", href: "mailto:wyvl.vivian@gmail.com" },
  { label: "LinkedIn", href: LINKEDIN_URL },
  { label: "GitHub", href: GITHUB_URL },
];

// Each credit: a lead-in, then its parts (plain text or links), joined as written.
export type CreditPart = string | FooterLink;
export const CREDITS: readonly { title: string; parts: readonly CreditPart[] }[] = [
  {
    title: "Icons",
    parts: [{ label: "Feather", href: "https://feathericons.com" }, " by Cole Bemis (MIT License)."],
  },
  {
    title: "Mockups",
    parts: [
      { label: "iPhone Mockups", href: "https://www.figma.com/community/file/1245067809749153743/iphone-mockups" },
      " and ",
      { label: "Browser Frame Mockup", href: "https://www.figma.com/community/file/1151134505891905844/browser-frame-mockup" },
      " from the Figma Community.",
    ],
  },
  {
    title: "Sounds",
    parts: [
      { label: "Interface Sounds", href: "https://kenney.nl/assets/interface-sounds" },
      " by Kenney (CC0); slide-in and fall-out sounds by ",
      { label: "oxidvideos", href: "https://pixabay.com/users/oxidvideos-37598254/" },
      " and ",
      { label: "Unknown Orbit", href: "https://pixabay.com/sv/sound-effects/musikalisk-unknown-orbit-143964/" },
      " by SoundReality, on Pixabay (Pixabay Content License).",
    ],
  },
];

export const BYLINE = "Designed and built by Vivian Lee";

export const ANALYTICS_NOTICE = "This site uses Microsoft Clarity to see how visitors use it. No cookies are stored.";
