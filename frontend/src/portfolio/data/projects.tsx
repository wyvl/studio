import type { ReactNode } from "react";
import type { SiteImageSrc } from "../../shared/site/components/Image";
import Text from "../../shared/site/components/Text";
import { CURSOR_LABEL_ATTR, DEMO_LINK_LABEL } from "./cursor";

// The live-demo links: the YOU pill reads "Open Live Demo" over them
const DEMO_LINK = { [CURSOR_LABEL_ATTR]: DEMO_LINK_LABEL };

// Portfolio project sections. Every coordinate is transcribed from the old portfolio.html, which used
// the exact x/y positions and sizes of the Figma frame "Frontend" (1287px content width).
// Desktop: left/top/w in px on the canvas. Phones: mx/my/mw in cqw of the column, mz = stacking order.

// Screenshots are pure captures framed in code (portfolio/components/Screenshot.tsx). left/top/w and mx/my/mw are the
// screenshot's VISIBLE rect; phone bezels and browser windows hang outside it, so the layout matches the old PNGs,
// which had a 26/18/26/34px margin + shadow baked in (docs/designs/2026-11-29-portfolio-case-study-frames-day-colours-folder-size.md).
type ShotBase = {
  kind: "shot";
  src: SiteImageSrc;
  alt: string;
  width: number; height: number;                     // the file's intrinsic px
  crop?: { x: number; y: number; w: number; h: number };   // legacy PNGs only: the screenshot inside its baked margin
  left: number; top: number; w: number;
  mx: number; my: number; mw: number; mz: number;
  delay: number;
};
export type Shot =
  | (ShotBase & { frame: "phone"; fill?: string })                // fill: screen colour below a short capture
  | (ShotBase & { frame: "web-light" | "web-dark"; url: string })  // url: address-bar text
  | (ShotBase & { frame: "plain" });

export type Label = {
  kind: "label";
  text: ReactNode;
  align: "left" | "right";
  left: number; top: number; w: number;
  mx: number; my: number; mw: number;
  delay: number;
};

export type ProjectId =
  | "wedding" | "visual-editors" | "design-system" | "analytics" | "guidelines"
  | "component-library" | "goal-template" | "diary-notes" | "toyota" | "watch";

// Decorative images in the page margins beside a case study: /new at ≥ SATELLITE_MIN_VW only, alt always "", placed
// outside SATELLITE_SAFE by satelliteGeometry.ts (docs/designs/2026-11-29-portfolio-folder-spill-belief-links-satellites.md).
type SatelliteBase = {
  side: "left" | "right";
  cy: number;          // canvas px: section top → the visible rect's centre
  w: number;           // canvas px: the visible rect's width (as Shot.w)
  rotate: number;      // CSS deg, clockwise positive
  push?: number;       // canvas px further out than the safe line (default 0)
  depth?: number;      // parallax multiplier (default 1), so two satellites of a section don't move in lockstep
  src: SiteImageSrc;
  width: number; height: number;                     // the file's intrinsic px
  crop?: { x: number; y: number; w: number; h: number };
};
export type Satellite =
  | (SatelliteBase & { frame: "phone"; fill?: string })
  | (SatelliteBase & { frame: "web-light" | "web-dark"; url: string })
  | (SatelliteBase & { frame: "float" });

export type Project = {
  id: ProjectId;
  top: number; height: number; mobileHeight: number;
  blob: { left: number; top: number };
  chips: { tags: readonly string[]; left: number; top: number; w: number; delay: number };
  desc: { title: string; body: readonly ReactNode[]; role: ReactNode; left: number; top: number; w: number; delay: number };
  items: readonly (Shot | Label)[];
  satellites?: readonly Satellite[];
};

// Canvas height of the desktop layout (px).
export const CANVAS_HEIGHT = 12420.1;

const BASE_PROJECTS: readonly Project[] = [
  {
    id: "wedding",
    top: 0, height: 801, mobileHeight: 227.1,
    blob: { left: 276.8, top: 138.3 },
    chips: { tags: ["React", "TypeScript", "Firebase", "Claude Code", "Spec-Driven Development", "UI/UX Design", "Procreate"], left: 374.7, top: 0, w: 752, delay: 0 },
    desc: {
      title: "Wedding Invitation & Event App",
      body: [
        "A mobile-first wedding experience designed and built from concept to implementation.",
        "Designed and built a wedding invitation and event app independently, taking ownership of the concept, UI/UX design, original illustrations created in Procreate and frontend development.",
        "Built interactive features including event information, real-time photo sharing, a digital check-in board, social interactions and voting. Used React, TypeScript and Firebase, with Claude Code supporting a spec-driven workflow, defining requirements and acceptance criteria before implementation, then reviewing and refining the generated code.",
      ],
      role: <><strong>Personal Project Live Demo</strong><br /><Text variant="inlineLink" isLink external href="/wedding-invitation" data={DEMO_LINK}>Wedding invitation</Text><br /><Text variant="inlineLink" isLink external href="/wedding-event-app" data={DEMO_LINK}>Wedding event app</Text></>,
      left: 192.7, top: 30, w: 939, delay: 120,
    },
    // shots and labels in page order (paint order matters for overlaps)
    items: [
      { kind: "shot", frame: "phone", src: "/portfolio/images/wedding-invite-cover.webp", alt: "Wedding invitation cover", width: 430, height: 921, left: 185.8, top: 264.6, w: 146.6, mx: 6.4, my: 8.8, mw: 38.1, mz: 1, delay: 900 },
      { kind: "shot", frame: "phone", src: "/portfolio/images/wedding-invite-map.webp", alt: "Illustrated wedding venue map", width: 430, height: 928, left: 370, top: 264.6, w: 146.2, mx: 55.5, my: 20.8, mw: 38, mz: 2, delay: 1080 },
      { kind: "shot", frame: "phone", src: "/portfolio/images/wedding-app-feed.webp", alt: "Event app photo feed", width: 340, height: 727, left: 595.2, top: 417.6, w: 145.7, mx: 2.8, my: 133.3, mw: 29.5, mz: 3, delay: 1260 },
      { kind: "shot", frame: "phone", src: "/portfolio/images/wedding-app-grid.webp", alt: "Event app hashtag grid", width: 340, height: 736, left: 785.4, top: 416.9, w: 146, mx: 35.1, my: 145.3, mw: 29.7, mz: 4, delay: 1440 },
      { kind: "shot", frame: "phone", src: "/portfolio/images/wedding-app-guestbook.webp", alt: "Event app guestbook", width: 340, height: 737, left: 982.6, top: 417.6, w: 146, mx: 67.6, my: 157.3, mw: 29.7, mz: 5, delay: 1620 },
      { kind: "label", text: <>Wedding <br />Invitation</>, align: "left", left: 178.4, top: 610, w: 255, mx: 0, my: 0, mw: 100, delay: 1820 },
      { kind: "label", text: "Wedding Event App", align: "right", left: 766.4, top: 762, w: 365, mx: 0, my: 125, mw: 100, delay: 1820 },
    ],
  },
  {
    id: "visual-editors",
    top: 1065.9, height: 1150.3, mobileHeight: 335.9,
    blob: { left: 317.2, top: 428.9 },
    chips: { tags: ["Vue", "UI Design", "UX Design", "Visual Editors", "Interaction Design", "Component Engineering", "Responsive Layouts"], left: 350, top: 0, w: 834, delay: 0 },
    desc: {
      title: "Visual Editors & Interaction Design",
      body: [
        "Designing and engineering complex editing experiences that feel consistent, intuitive and familiar across the platform.",
        "Entegy provides event organisers with a range of visual editors to customise their event experiences, including websites, registration forms, badges, emails, mobile apps and floor plans. I worked across six production editors, taking responsibility for both UI/UX design and frontend implementation using Vue 3.",
        <><b>Engineering a consistent editing experience</b> <br />Each editor had its own requirements and interaction challenges. I designed and developed specialised, reusable Vue components to support complex interactions such as drag-and-drop, resizing, rotation, live previews, dynamic layouts, custom fields and preset alignment.</>,
        "As part of the redesign, I brought the editors together under a shared visual language and interaction model. Common controls and behaviours were made consistent across editors, allowing users to move between tools without having to relearn familiar actions, while retaining the unique functionality of each editor.",
      ],
      role: <><strong>UI/UX Designer &amp; Frontend Developer</strong><br />Entegy<br />Jun 2021 - Jun 2026</>,
      left: 162, top: 33, w: 1021, delay: 120,
    },
    // shots and labels in page order (paint order matters for overlaps)
    items: [
      { kind: "shot", frame: "web-light", src: "/portfolio/images/editor-registration-page.webp", alt: "Event registration page", width: 704, height: 448, crop: { x: 26, y: 18, w: 652, h: 396 }, url: "innovate2027expo.com.au", left: 426, top: 401.3, w: 326, mx: 30.7, my: 8.3, mw: 66.7, mz: 1, delay: 1080 },
      { kind: "shot", frame: "web-light", src: "/portfolio/images/editor-registration-builder.webp", alt: "Registration form builder", width: 628, height: 402, crop: { x: 26, y: 18, w: 576, h: 350 }, url: "entegy.com.au", left: 110, top: 432.3, w: 288, mx: 2.6, my: 29.3, mw: 58.7, mz: 2, delay: 900 },
      { kind: "shot", frame: "phone", src: "/portfolio/images/editor-registration-mobile.webp", alt: "Registration form on mobile", width: 246, height: 474, crop: { x: 26, y: 18, w: 194, h: 422 }, left: 385, top: 466.3, w: 97, mx: 55.4, my: 39.2, mw: 18.1, mz: 3, delay: 1260 },
      { kind: "label", text: <>Registration <br />Form</>, align: "left", left: 110, top: 626.3, w: 255, mx: 0, my: 0, mw: 100, delay: 3080 },
      { kind: "shot", frame: "web-light", src: "/portfolio/images/editor-floorplan-desktop.webp", alt: "Floor plan editor", width: 750, height: 455, url: "entegy.com.au", left: 736, top: 548.3, w: 316, mx: 2.7, my: 104.4, mw: 66.5, mz: 4, delay: 1440 },
      { kind: "shot", frame: "phone", src: "/portfolio/images/editor-floorplan-mobile.webp", alt: "Floor plan on mobile", width: 290, height: 627, left: 1063, top: 548.3, w: 128, mx: 71.6, my: 100.3, mw: 25.8, mz: 5, delay: 1620 },
      { kind: "label", text: "Floor Plan", align: "left", left: 736, top: 752.3, w: 255, mx: 0, my: 92, mw: 100, delay: 3080 },
      { kind: "shot", frame: "web-light", src: "/portfolio/images/editor-email-builder.webp", alt: "Email template builder", width: 718, height: 456, crop: { x: 26, y: 18, w: 666, h: 404 }, url: "entegy.com.au", left: 143, top: 768.3, w: 333, mx: 2.5, my: 180.3, mw: 64.9, mz: 6, delay: 1800 },
      { kind: "shot", frame: "phone", src: "/portfolio/images/editor-email-alerts.webp", alt: "Mobile alerts", width: 284, height: 556, crop: { x: 26, y: 18, w: 232, h: 504 }, left: 569, top: 768.3, w: 116, mx: 75.5, my: 182.2, mw: 22.1, mz: 8, delay: 1980 },
      { kind: "shot", frame: "phone", src: "/portfolio/images/editor-email-mobile.webp", alt: "Welcome email on mobile", width: 286, height: 538, crop: { x: 26, y: 18, w: 234, h: 486 }, fill: "#f8f8f8", left: 466.3, top: 830.3, w: 112.4, mx: 49.9, my: 190.2, mw: 21.2, mz: 7, delay: 2160 },
      { kind: "label", text: <>Email/<wbr /><br />Notification</>, align: "left", left: 143, top: 983.3, w: 255, mx: 0, my: 172, mw: 100, delay: 3080 },
      { kind: "shot", frame: "web-light", src: "/portfolio/images/editor-badge-builder.webp", alt: "Badge builder", width: 724, height: 460, crop: { x: 26, y: 18, w: 672, h: 408 }, url: "entegy.com.au", left: 887, top: 848.3, w: 336, mx: 29.6, my: 268.3, mw: 67.8, mz: 9, delay: 2520 },
      { kind: "shot", frame: "plain", src: "/portfolio/images/editor-badge-attendee.webp", alt: "Attendee badge", width: 226, height: 316, crop: { x: 0, y: 0, w: 226, h: 316 }, left: 750, top: 827.3, w: 113, mx: 1, my: 260.5, mw: 25, mz: 10, delay: 2340 },
      { kind: "shot", frame: "plain", src: "/portfolio/images/editor-badge-exhibitor.webp", alt: "Exhibitor badge", width: 390, height: 550, left: 750, top: 992.8, w: 110, mx: 1, my: 298.6, mw: 24.1, mz: 11, delay: 2700 },
      { kind: "shot", frame: "plain", src: "/portfolio/images/editor-badge-small.webp", alt: "Small badge", width: 260, height: 185, left: 885, top: 1065.3, w: 109, mx: 29, my: 316.7, mw: 23.2, mz: 12, delay: 2880 },
      { kind: "label", text: "Badge", align: "right", left: 966, top: 1074.3, w: 255, mx: 0, my: 254, mw: 100, delay: 3080 },
    ],
  },
  {
    id: "design-system",
    top: 2540.9, height: 1034.3, mobileHeight: 221.8,
    blob: { left: 311.1, top: 332.4 },
    chips: { tags: ["Vue 3", "Design Systems", "Design Tokens", "Event-Based Theming", "Storybook", "Component Architecture", "Product Thinking"], left: 241.2, top: 0, w: 907, delay: 0 },
    desc: {
      title: "Event-Themed Design System & Domain Components",
      body: [
        "Building a flexible design foundation with reusable components that adapt to event branding, product logic and user workflows.",
        "I designed and developed Entegy's design system from scratch, establishing reusable Vue components, design tokens and Storybook documentation. It provided a consistent foundation across desktop, mobile and CMS experiences, with responsive layouts and interactions tailored to different devices.",
        "I also built an event-based theming system, allowing components to adapt to each event's colours, shadow styles and corner roundness. I extended Storybook to preview components using the selected event's theme.",
        "Beyond visual components, I developed reusable domain components that encapsulated product logic and business rules. Drawing on my deep understanding of event workflows and user needs, I helped ensure consistent behaviour across the platform. I also designed and developed the web and mobile app redesign, considering how experiences connected across the wider product ecosystem, including the Windows-based kiosk application.",
      ],
      role: <><strong>UI/UX Designer &amp; Frontend Developer</strong><br />Entegy<br />Jun 2021 - Jun 2026</>,
      left: 139.1, top: 30.3, w: 999, delay: 120,
    },
    // shots and labels in page order (paint order matters for overlaps)
    items: [
      { kind: "shot", frame: "phone", src: "/portfolio/images/ds-app-home.webp", alt: "Event app home", width: 350, height: 694, crop: { x: 26, y: 18, w: 298, h: 642 }, left: 574.4, top: 417.3, w: 148.5, mx: 3.3, my: 93.6, mw: 26.3, mz: 3, delay: 900 },
      { kind: "shot", frame: "phone", src: "/portfolio/images/ds-app-session.webp", alt: "Keynote session Q&A", width: 300, height: 649, left: 627.1, top: 647.3, w: 148, mx: 19.3, my: 153.6, mw: 26.4, mz: 6, delay: 1620 },
      { kind: "shot", frame: "phone", src: "/portfolio/images/ds-app-meeting.webp", alt: "Meeting detail", width: 348, height: 692, crop: { x: 26, y: 18, w: 296, h: 640 }, left: 746.1, top: 467.3, w: 148, mx: 36.8, my: 99.6, mw: 26.4, mz: 4, delay: 1260 },
      { kind: "shot", frame: "phone", src: "/portfolio/images/ds-app-keynote.webp", alt: "Closing session detail", width: 348, height: 694, crop: { x: 26, y: 18, w: 296, h: 642 }, left: 939.1, top: 561.3, w: 148, mx: 70.3, my: 105.6, mw: 26.4, mz: 5, delay: 1440 },
      { kind: "shot", frame: "web-light", src: "/portfolio/images/ds-cms-dashboard.webp", alt: "Exhibitor CMS dashboard", width: 804, height: 508, crop: { x: 26, y: 18, w: 752, h: 456 }, url: "entegy.com.au", left: 175.1, top: 447.3, w: 376, mx: 2.5, my: 1.7, mw: 73, mz: 1, delay: 1080 },
      { kind: "shot", frame: "phone", src: "/portfolio/images/ds-app-profile.webp", alt: "Attendee profile", width: 348, height: 694, crop: { x: 26, y: 18, w: 296, h: 642 }, left: 820.1, top: 696.3, w: 148, mx: 53.3, my: 159.6, mw: 26.4, mz: 7, delay: 1980 },
      { kind: "shot", frame: "web-light", src: "/portfolio/images/ds-cms-schedule.webp", alt: "Schedule session editor", width: 820, height: 497, url: "entegy.com.au", left: 213.1, top: 694.3, w: 369, mx: 24.6, my: 39.8, mw: 72.9, mz: 2, delay: 1800 },
    ],
  },
  {
    id: "analytics",
    top: 3893.9, height: 866, mobileHeight: 97.4,
    blob: { left: 339.2, top: 176.1 },
    chips: { tags: ["Product Strategy", "Product Vision", "UX Roadmapping", "Product Thinking", "Strategic Planning", "Stakeholder Alignment"], left: 226.1, top: 0, w: 854, delay: 0 },
    desc: {
      title: "Analytics UX Roadmap Planning",
      body: [
        <>Developed a UX roadmap to help the business evolve Analytics <br />from a standalone feature into a fully considered product.</>,
        <>Recognised the need for a shift in how the business approached Analytics and initiated a broader <br />discussion around its product direction, user experience, and long-term value.</>,
        <>Presented the roadmap to the CEO and team, receiving highly positive feedback for helping shape a <br />clearer product vision and providing a stronger foundation for future development.</>,
      ],
      role: <><strong>Design Engineer</strong><br />intelliHR<br />Mar 2021 - Jun 2021</>,
      left: 144.1, top: 30, w: 939, delay: 120,
    },
    // shots and labels in page order (paint order matters for overlaps)
    items: [
      { kind: "shot", frame: "web-light", src: "/portfolio/images/analytics-miro.webp", alt: "Analytics UX planning board", width: 1340, height: 837, url: "miro.com", left: 103.1, top: 374, w: 670, mx: 1.5, my: 1.1, mw: 78.9, mz: 1, delay: 900 },
      { kind: "shot", frame: "plain", src: "/portfolio/images/analytics-timeline.webp", alt: "UX roadmap timeline", width: 950, height: 534, left: 269.1, top: 584, w: 472, mx: 3.6, my: 57.1, mw: 58.8, mz: 2, delay: 1260 },
      { kind: "shot", frame: "plain", src: "/portfolio/images/analytics-bubbles.webp", alt: "Analytics product vision", width: 980, height: 551, left: 695.1, top: 492, w: 489, mx: 37.6, my: 35.1, mw: 60.8, mz: 3, delay: 1080 },
      { kind: "shot", frame: "plain", src: "/portfolio/images/analytics-feedback.webp", alt: "Feedback on the planning session", width: 520, height: 199, left: 864.1, top: 749, w: 260, mx: 58, my: 77.4, mw: 40, mz: 4, delay: 1440 },
    ],
  },
  {
    id: "guidelines",
    top: 5196.7, height: 700, mobileHeight: 106.7,
    blob: { left: 269.6, top: 124.5 },
    chips: { tags: ["Design Systems", "Design Guidelines", "UI Documentation", "Design Consistency", "Developer Experience", "Cross-team Collaboration"], left: 255.1, top: 0, w: 938, delay: 0 },
    desc: {
      title: "UI Component Design System Guidelines",
      body: [
        <>Created high-level design system guidelines to establish consistent <br />UI patterns and principles across the product.</>,
        <>Developed documentation to help designers maintain visual consistency <br />and provide software developers with clear guidance <br />when implementing UI components and features.</>,
        <>The guidelines became particularly valuable when design resources were limited, enabling developers <br />across different teams to make consistent design decisions <br />and maintain a cohesive user experience with less reliance on dedicated designers.</>,
      ],
      role: <><strong>Full Stack Software</strong> Engineer<br />intelliHR<br />Aug 2018 - Mar 2021</>,
      left: 270.1, top: 30, w: 922, delay: 120,
    },
    // shots and labels in page order (paint order matters for overlaps)
    items: [
      { kind: "shot", frame: "web-light", src: "/portfolio/images/guidelines-list.webp", alt: "List page guideline", width: 730, height: 493, url: "intellihr.com", left: 82.1, top: 438, w: 363, mx: 2.1, my: 1.5, mw: 59.7, mz: 1, delay: 900 },
      { kind: "shot", frame: "web-light", src: "/portfolio/images/guidelines-form.webp", alt: "Form page guideline", width: 690, height: 466, url: "intellihr.com", left: 480.1, top: 438, w: 345, mx: 38.2, my: 27.6, mw: 59.5, mz: 2, delay: 1080 },
      { kind: "shot", frame: "web-light", src: "/portfolio/images/guidelines-content.webp", alt: "Content page guideline", width: 690, height: 466, url: "intellihr.com", left: 860.1, top: 438, w: 345, mx: 6.2, my: 59.6, mw: 59.5, mz: 3, delay: 1260 },
    ],
  },
  {
    id: "component-library",
    top: 6400.1, height: 875, mobileHeight: 126.9,
    blob: { left: 265, top: 146.9 },
    chips: { tags: ["Design Systems", "Component Architecture", "React", "Reusable Components", "UI Engineering", "Component Maintenance", "Cross-team Collaboration"], left: 100.6, top: 0, w: 1063, delay: 0 },
    desc: {
      title: "Internal Component Library",
      body: [
        <>Developed and maintained an internal React component library as part of the company's design system, <br />providing reusable UI components shared across multiple development teams.</>,
        <>Designed and built various components from scratch, including data tables, filter controllers, <br />and Font Awesome icon buttons. Also maintained and enhanced existing components to ensure <br />consistency, usability, and continued alignment with the evolving design system.</>,
        <>The component library was adopted across multiple teams and received positive feedback from developers, <br />helping streamline frontend development and maintain a consistent user experience throughout the platform.</>,
      ],
      role: <><strong>Full Stack Software</strong> Engineer<br />intelliHR<br />Aug 2018 - Mar 2021</>,
      left: 145.6, top: 33, w: 1014, delay: 120,
    },
    // shots and labels in page order (paint order matters for overlaps)
    items: [
      { kind: "shot", frame: "web-light", src: "/portfolio/images/library-pip.webp", alt: "Initiate performance improvement plan form", width: 730, height: 515, url: "intellihr.com", left: 846.6, top: 526, w: 363, mx: 40.1, my: 81.4, mw: 57.9, mz: 1, delay: 1260 },
      { kind: "shot", frame: "web-light", src: "/portfolio/images/library-update-job.webp", alt: "Update job form", width: 750, height: 527, url: "intellihr.com", left: 407.6, top: 400, w: 373, mx: 34.1, my: 1.4, mw: 59.8, mz: 2, delay: 900 },
      { kind: "shot", frame: "web-light", src: "/portfolio/images/library-form-modal.webp", alt: "Form modal component", width: 410, height: 258, url: "intellihr.com", left: 464.6, top: 732, w: 201, mx: 4.2, my: 81.5, mw: 33.6, mz: 5, delay: 1620 },
      { kind: "shot", frame: "web-light", src: "/portfolio/images/library-icon-button.webp", alt: "Component library documentation", width: 830, height: 577, url: "intellihr.com", left: 111.6, top: 489, w: 412, mx: 1.8, my: 31.3, mw: 58.3, mz: 3, delay: 1080 },
      { kind: "shot", frame: "web-light", src: "/portfolio/images/library-modal.webp", alt: "Content modal component", width: 580, height: 361, url: "intellihr.com", left: 576.6, top: 563, w: 287, mx: 48.2, my: 43.5, mw: 47.7, mz: 4, delay: 1440 },
    ],
  },
  {
    id: "goal-template",
    top: 7711.9, height: 994.7, mobileHeight: 121.8,
    blob: { left: 212.5, top: 125.1 },
    chips: { tags: ["Customer Feedback", "Product Improvement", "UX Design", "UI Design", "React Development"], left: 461.1, top: 0, w: 660, delay: 0 },
    desc: {
      title: "Goal Template Feature & Document Tab Redesign",
      body: [
        <>Improved two key areas of the intelliHR platform based on customer feedback, <br />focusing on usability, efficiency, and overall user experience.</>,
        <>For the Goal Template feature, collaborated with the team on design and implementation using React. <br />The feature received excellent feedback from customers and the Customer Success team, <br />particularly for saving time when creating goals.</>,
        <>On the back end, built the APIs and data model for creating, storing, and applying goal templates, <br />so templates could be shared across the organisation and reused when setting goals.</>,
        <>For the Document Tab redesign, worked closely with designers to refine the user experience and <br />reimplemented the entire feature using React. The redesigned feature went on to become <br />one of the most frequently used features in the platform.</>,
      ],
      role: <><strong>Full Stack Software</strong> Engineer<br />intelliHR<br />Aug 2018 - Mar 2021</>,
      left: 164.1, top: 32.7, w: 954, delay: 120,
    },
    // shots and labels in page order (paint order matters for overlaps)
    items: [
      { kind: "shot", frame: "phone", src: "/portfolio/images/goal-create.webp", alt: "Create goal template", width: 350, height: 621, fill: "#f8f8f8", left: 149.4, top: 488.7, w: 167.4, mx: 5.7, my: 1.6, mw: 30.6, mz: 1, delay: 900 },
      { kind: "shot", frame: "phone", src: "/portfolio/images/goal-library.webp", alt: "Goal template library", width: 350, height: 629, fill: "#f8f8f8", left: 370.1, top: 616.7, w: 167, mx: 35.6, my: 23.7, mw: 30.9, mz: 2, delay: 1260 },
      { kind: "shot", frame: "plain", src: "/portfolio/images/goal-feedback.webp", alt: "Feedback from Customer Success", width: 690, height: 228, left: 285.1, top: 510.7, w: 336, mx: 26.4, my: 5.6, mw: 61.3, mz: 3, delay: 1080 },
      { kind: "shot", frame: "web-light", src: "/portfolio/images/goal-documents.webp", alt: "Redesigned documents tab", width: 880, height: 447, url: "intellihr.com", left: 608.1, top: 642.7, w: 440, mx: 35.8, my: 77.3, mw: 62.3, mz: 4, delay: 1440 },
      { kind: "shot", frame: "plain", src: "/portfolio/images/goal-documents-feedback.webp", alt: "Feedback on the documents page", width: 850, height: 138, left: 782.1, top: 777.7, w: 425, mx: 20.2, my: 103.6, mw: 73.5, mz: 5, delay: 1620 },
    ],
  },
  {
    id: "diary-notes",
    top: 9210.5, height: 833, mobileHeight: 98.9,
    blob: { left: 295.6, top: 92.8 },
    chips: { tags: ["Product Thinking", "Problem Solving", "Design Thinking Workshop", "Customer Research", "UX Design", "UI Mockups", "React Development"], left: 169.1, top: 0, w: 977, delay: 0 },
    desc: {
      title: "Diary Notes, Private Notes & Performance Improvement Plan",
      body: [
        <>Identified opportunities to improve the product based on customer feedback <br />in the performance management domain.</>,
        <>Initiated and facilitated design thinking sessions with the team, CEO, and CTO to understand customer <br />pain points, explore potential solutions, and define feature requirements. Translated the discussions <br />into design mockups and user experiences, then collaborated with the team to implement <br />all three features using React.</>,
        <>On the back end, designed and built the APIs and data models for diary notes, private notes, and <br />performance improvement plans, including the permission rules that keep private notes visible only to their author.</>,
      ],
      role: <><strong>Full Stack Software</strong> Engineer<br />intelliHR<br />Aug 2018 - Mar 2021</>,
      left: 219.1, top: 33, w: 927, delay: 120,
    },
    // shots and labels in page order (paint order matters for overlaps)
    items: [
      { kind: "shot", frame: "web-light", src: "/portfolio/images/diary-miro.webp", alt: "Design thinking workshop board", width: 1310, height: 655, url: "miro.com", left: 139.1, top: 351, w: 653, mx: 1.5, my: 1.1, mw: 76.9, mz: 1, delay: 900 },
      { kind: "shot", frame: "web-light", src: "/portfolio/images/diary-pip.webp", alt: "Performance improvement plan", width: 670, height: 739, url: "intellihr.com", left: 547.1, top: 413, w: 333, mx: 51.8, my: 19.3, mw: 46.4, mz: 2, delay: 1080 },
      { kind: "shot", frame: "web-light", src: "/portfolio/images/diary-add-note.webp", alt: "Add note to PIP", width: 620, height: 476, url: "intellihr.com", left: 331.1, top: 580, w: 306, mx: 10, my: 41.4, mw: 46.1, mz: 3, delay: 1260 },
      { kind: "shot", frame: "web-light", src: "/portfolio/images/diary-private-notes.webp", alt: "Private notes", width: 760, height: 273, url: "intellihr.com", left: 850.1, top: 558, w: 378, mx: 40, my: 73.4, mw: 58, mz: 4, delay: 1440 },
    ],
  },
  {
    id: "toyota",
    top: 10363.3, height: 751, mobileHeight: 129.2,
    blob: { left: 303.5, top: 102 },
    chips: { tags: ["Vue.js", "Frontend Development", "Rapid codebase onboarding", "Feature implementation", "Team collaboration"], left: 356.6, top: 0, w: 781, delay: 0 },
    desc: {
      title: "Toyota Universal Street Games Global Campaigns",
      body: [
        <>A global campaign platform developed for Toyota to support its competition and <br />marketing initiatives.</>,
        <>Joined the project midway through development, quickly onboarded to the <br />existing Vue.js codebase, and contributed to ongoing feature implementation. <br />Worked closely with the team to debug issues, maintain the website, <br />and ensure a smooth development process.</>,
        "The project received excellent feedback from Toyota.",
      ],
      role: <><strong>Software</strong> Developer<br />Smarte<br />Mar 2018 - Aug 2018</>,
      left: 399.6, top: 30, w: 739, delay: 120,
    },
    // shots and labels in page order (paint order matters for overlaps)
    items: [
      { kind: "shot", frame: "web-dark", src: "/portfolio/images/toyota-desktop.webp", alt: "Universal Street Games shortlist gallery", width: 520, height: 1277, url: "universalstreetgames.com", left: 116.6, top: 97, w: 258, mx: 1.7, my: 1.2, mw: 33.6, mz: 1, delay: 900 },
      { kind: "shot", frame: "phone", src: "/portfolio/images/toyota-music.webp", alt: "Music shortlist", width: 310, height: 598, fill: "#101010", left: 619.9, top: 406, w: 150.3, mx: 71.7, my: 15.5, mw: 24.7, mz: 2, delay: 1260 },
      { kind: "shot", frame: "phone", src: "/portfolio/images/toyota-vote.webp", alt: "Vote for your favourite", width: 310, height: 598, fill: "#000000", left: 421.2, top: 408, w: 150.8, mx: 38.6, my: 5.5, mw: 24.9, mz: 3, delay: 1080 },
      { kind: "shot", frame: "phone", src: "/portfolio/images/toyota-menu.webp", alt: "Shortlist menu", width: 310, height: 598, fill: "#000000", left: 1009.7, top: 405, w: 150.8, mx: 71.8, my: 71.5, mw: 24.5, mz: 4, delay: 1620 },
      { kind: "shot", frame: "phone", src: "/portfolio/images/toyota-profile.webp", alt: "Competitor profile", width: 300, height: 579, fill: "#181818", left: 820.2, top: 407, w: 149.9, mx: 38.7, my: 61.5, mw: 24.6, mz: 5, delay: 1440 },
    ],
  },
  {
    id: "watch",
    top: 11516.1, height: 864, mobileHeight: 76.4,
    blob: { left: 356, top: 112 },
    chips: { tags: ["Product Research", "Competitor Analysis", "UX Design", "UI Design", "User flow", "Prototyping", "Sketch"], left: 418.6, top: 0, w: 739, delay: 0 },
    desc: {
      title: "Online Watch Customisation System",
      body: [
        <>Designed a one-of-a-kind online watch customisation experience, allowing customers to create their own <br />personalised watches across desktop and mobile devices.</>,
        <>Researched and benchmarked customisation experiences from established brands such as Nike to understand user <br />expectations and explore interaction patterns. Translated these insights into the system's UX, interface designs, <br />and user flows, creating mockups and interactive prototypes in Sketch to validate the experience.</>,
        <>The resulting design helped customers easily bring their unique watch designs to life. It was also featured in the <br />product's Indiegogo campaign, which reached 100% funding within just 1.5 hours.</>,
      ],
      role: <><strong>UI &amp; UX Design Intern</strong><br />EONIQ &amp; Busicat (Hong Kong)<br />Dec 2015 - Feb 2016</>,
      left: 97.6, top: 33, w: 1060, delay: 120,
    },
    // shots and labels in page order (paint order matters for overlaps)
    items: [
      { kind: "shot", frame: "web-light", src: "/portfolio/images/watch-desktop.webp", alt: "Watch customiser on desktop", width: 1150, height: 576, url: "eoniq.co", left: 183.6, top: 403, w: 571, mx: 1.6, my: 1.1, mw: 70.8, mz: 1, delay: 900 },
      { kind: "shot", frame: "plain", src: "/portfolio/images/watch-indiegogo.webp", alt: "Indiegogo campaign, 100% funded within 1.5 hours", width: 690, height: 735, left: 826.6, top: 482, w: 343, mx: 61.4, my: 33, mw: 37.2, mz: 3, delay: 1260 },
      { kind: "shot", frame: "phone", src: "/portfolio/images/watch-mobile.webp", alt: "Watch customiser on mobile", width: 280, height: 446, fill: "#e8e8e8", left: 671.9, top: 465, w: 137.4, mx: 40.6, my: 23.1, mw: 16.8, mz: 2, delay: 1080 },
    ],
  },
];

// Satellites per section, from Figma "scrolling into portfolio 9" (1–2 each; phones mostly right, browsers mostly left).
const SATELLITES: Partial<Record<ProjectId, readonly Satellite[]>> = {
  wedding: [
    { side: "right", frame: "phone", src: "/portfolio/images/wedding-invite-cover.webp", width: 430, height: 921, w: 172, rotate: -15, cy: 420 },
  ],
  "visual-editors": [
    { side: "left", frame: "web-light", src: "/portfolio/images/editor-registration-builder.webp", width: 628, height: 402, crop: { x: 26, y: 18, w: 576, h: 350 }, url: "entegy.com.au", w: 440, rotate: 20, cy: 520 },
    { side: "right", frame: "phone", src: "/portfolio/images/editor-registration-mobile.webp", width: 246, height: 474, crop: { x: 26, y: 18, w: 194, h: 422 }, w: 150, rotate: 12, cy: 760 },
  ],
  "design-system": [
    { side: "right", frame: "phone", src: "/portfolio/images/ds-app-home.webp", width: 350, height: 694, crop: { x: 26, y: 18, w: 298, h: 642 }, w: 172, rotate: 14, cy: 520 },
  ],
  analytics: [
    { side: "left", frame: "web-light", src: "/portfolio/images/analytics-dashboard-light.webp", width: 920, height: 730, url: "intellihr.com", w: 460, rotate: -12, cy: 300 },
    { side: "right", frame: "web-dark", src: "/portfolio/images/analytics-dashboard-dark.webp", width: 920, height: 705, url: "intellihr.com", w: 460, rotate: 10, cy: 480 },
  ],
  guidelines: [
    { side: "right", frame: "web-light", src: "/portfolio/images/guidelines-list.webp", width: 730, height: 493, url: "intellihr.com", w: 420, rotate: -14, cy: 330 },
  ],
  "component-library": [
    { side: "left", frame: "web-dark", src: "/portfolio/images/library-styleguidist.webp", width: 920, height: 904, url: "github.com", w: 440, rotate: 12, cy: 400 },
  ],
  "goal-template": [
    { side: "right", frame: "phone", src: "/portfolio/images/goal-library.webp", width: 350, height: 629, fill: "#f8f8f8", w: 172, rotate: 12, cy: 640 },
  ],
  "diary-notes": [
    { side: "left", frame: "web-light", src: "/portfolio/images/diary-miro.webp", width: 1310, height: 655, url: "miro.com", w: 480, rotate: -10, cy: 380 },
  ],
  // stand-in until the owner supplies the "ARE YOU UP FOR THE CHALLENGE?" capture
  toyota: [
    { side: "right", frame: "phone", src: "/portfolio/images/toyota-vote.webp", width: 310, height: 598, fill: "#000000", w: 172, rotate: -12, cy: 380 },
  ],
  watch: [
    { side: "left", frame: "float", src: "/portfolio/images/watch-float-silver-mesh.webp", width: 600, height: 933, w: 240, rotate: -18, cy: 470 },
    { side: "right", frame: "float", src: "/portfolio/images/watch-float-rosegold-skeleton.webp", width: 600, height: 880, w: 220, rotate: 16, cy: 220 },
  ],
};

export const PROJECTS: readonly Project[] = BASE_PROJECTS.map((p) => ({ ...p, satellites: SATELLITES[p.id] }));
