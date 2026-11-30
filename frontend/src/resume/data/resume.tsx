/* eslint-disable react-refresh/only-export-components -- a content module: it exports data, never components */
import type { ReactNode } from "react";
import type { ResumeVariant } from "../../shared/site/routes";
import type { DotListContent } from "../../shared/site/components/DotList";
import type { BlobTone } from "../../shared/site/components/GradientBlob";
import type { LinkHref } from "../../shared/site/components/SiteLink";
import type { IconName } from "../../shared/site/components/icons";
import { REFERENCES as LOCAL_REFERENCES } from "virtual:resume-references";

// Resume content, transcribed from the old resume.html / resume-design.html / resume-referee.html.
// Pagination is explicit: each sheet is a fixed A4 box in print, and its entries were placed by hand.

export type SkillKey =
  | "languages" | "frameworks" | "apis" | "ai" | "testing" | "tools" | "designSystems" | "customer" | "analytics";
export type SkillGroup = { label: string; tags: readonly string[] };

export type ContactRow = { icon: IconName; text: string; href?: LinkHref; caption?: string; top: string };

export type ResumeEntry = {
  title: ReactNode;
  org: ReactNode;
  date?: string;
  demos?: { heading: string; links: readonly { href: LinkHref; text: string }[] };
  list?: DotListContent;                      // bullets
  major?: string;                             // education: line above the bullets
  references?: readonly { label: "Phone" | "Email"; href: `tel:${string}` | `mailto:${string}`; text: string }[];
  tail?: number;                              // --tail: timeline segment runs this far past the text (px)
};

export type SectionHeading = "Skills" | "Experience" | "Projects" | "Education" | "References";

export type ResumeBlock =
  | { kind: "hero" }
  | { kind: "heading"; heading: SectionHeading; className: string }   // className: margins (layout)
  | { kind: "skills" }
  | {
      kind: "entries";
      entries: readonly ResumeEntry[];
      fill?: boolean;               // .fill: the last entry stretches its timeline to the sheet bottom
      space?: number;               // --space: gap between entries (default 12px)
      tail?: number;                // --tail default for the group
      firstPage?: boolean;          // page-1 lists keep clear of the hero blob (.page-1 ul.bullets)
    };

export type ResumeSheetLayout = {
  className: string;                                        // per-sheet padding: print / screen / phone
  blobs: readonly { tone: BlobTone; className: string }[];
  topLine?: { height: number };                             // timeline piece above the first block (pages 2–3)
  screenTail: number;                                       // on screen, last .fill entry trails this far (px)
  blocks: readonly ResumeBlock[];
};

export type ResumeVariantConfig = {
  headline?: string;                                        // one line under the name
  summary: readonly [ReactNode, ReactNode];
  portfolioUrl: `https://wyvlvivian.web.app/${string}`;   // absolute: must survive print/PDF
  skillsOrder: readonly SkillKey[];
  sheets: readonly ResumeSheetLayout[];
};

// The hero's contact rows; the Portfolio row points at the variant's own portfolio.
export const contactRows = (portfolioUrl: ResumeVariantConfig["portfolioUrl"]): readonly ContactRow[] => [
    { icon: "phone", text: "0452 201 760", href: "tel:0452201760", top: "top-[199.5px]" },
    { icon: "mail", text: "wyvl.vivian@gmail.com", href: "mailto:wyvl.vivian@gmail.com", top: "top-[235.5px]" },
    { icon: "location", text: "Brisbane, Australia", top: "top-[273.5px]" },
    { icon: "linkedin", text: "https://www.linkedin.com/in/wyvl-vivian/", href: "https://www.linkedin.com/in/wyvl-vivian/", top: "top-[309.5px]" },
    { icon: "portfolio", text: portfolioUrl, href: portfolioUrl, caption: "Portfolio", top: "top-[346.5px]" },
];

export const SKILLS = {
  languages: { label: "Languages", tags: ["TypeScript", "JavaScript", "GraphQL", "HTML", "CSS", "SASS"] },
  frameworks: { label: "Frameworks & Libraries", tags: ["React", "Vue", "Redux", "Vite", "Tailwind CSS", "Styled Components"] },
  apis: { label: "APIs & Backend", tags: ["GraphQL APIs", "REST API design & endpoints", "Node.js", "Firebase", "Frontend / Backend integration"] },
  ai: { label: "AI-Native Development", tags: ["Claude Code", "Spec-driven development (SDD)", "Agent-directed code generation", "AI output review & verification"] },
  testing: { label: "Testing & Quality", tags: ["Jest", "Cypress", "Unit, integration, E2E, component & interaction testing", "Code review"] },
  tools: { label: "DevOps & Tools", tags: ["Git", "GitHub", "GitLab", "Bitbucket", "NPM", "Yarn", "Docker", "Jenkins"] },
  designSystems: { label: "Design Systems & UI", tags: ["Component architecture", "Component libraries", "Design System", "Storybook", "React Styleguidist", "Design Tokens", "Figma", "Prototyping"] },
  customer: { label: "Customer & Product", tags: ["Customer discovery", "User research", "Design-thinking workshops", "Requirements analysis", "Task breakdown & estimation", "UX roadmapping", "Stakeholder presentations"] },
  analytics: { label: "Product Analytics", tags: ["Pendo", "Segment"] },
} as const satisfies Record<SkillKey, SkillGroup>;

const ENTEGY: ResumeEntry = {
  title: "UI/UX Designer & Frontend Developer",
  org: "Entegy",
  date: "Jun 2021 - Jun 2026",
  list: {
    variant: "default",
    loose: true,
    items: [
      <><b>Owned 6 customer-facing visual editors</b> in Vue 3 and TypeScript (website, registration form, event badge with QR codes, email, app and floor plan), taking each <b>from requirements through design, build and release</b> for event organisers.</>,
      <>Turned event organisers' workflows into <b>domain components</b> that hold the product's business rules, consistent across desktop, mobile, the CMS and the Windows kiosk app.</>,
      <>Analysed feature requirements across frontend and backend, broke features into estimable tasks, and <b>defined API endpoint contracts</b> with backend engineers so features <b>shipped end to end without integration blockers</b>.</>,
      <>Built <b>real-time editing interactions</b> (drag-and-drop, resizing, rotation, live previews, dynamic layouts, custom fields, preset alignment and design themes), and fixed rendering bottlenecks by memoising computed state and debouncing live previews.</>,
      <>Unified all 6 editors under <b>one interaction model and visual language</b>, so customers can move between tools without relearning core actions.</>,
      <>Built the company's <b>design system</b> from scratch in Vue and Storybook, with documented patterns, <b>interaction tests</b> and <b>per-event theming</b>, and led the gradual <b>migration from ad-hoc Tailwind CSS to shared components</b> without pausing feature delivery.</>,
    ],
  },
};

const PAGE_2_EXPERIENCE: readonly ResumeEntry[] = [
  {
    title: "Design Engineer",
    org: "intelliHR  (fast-growing HR SaaS startup)",
    date: "Mar 2021 - Jun 2021",
    list: {
      variant: "default",
      loose: true,
      items: [
        "Took on product design during a company restructure while continuing to ship React code, turning user research into journeys, personas and prototypes.",
        <>Identified that Analytics needed a different product approach, built a UX roadmap, and <b>presented it to the CEO and leadership</b>, who gave strong positive feedback.</>,
        <>Grew the existing React/TypeScript component library into a <b>50+ component design system</b> (React Styleguidist, Styled Components) used by 4+ domain teams, and built a new design system from scratch for the analytics team.</>,
      ],
    },
  },
  {
    title: "Full Stack Software Engineer",
    org: "intelliHR",
    date: "Aug 2018 - Mar 2021",
    tail: 20,
    list: {
      variant: "default",
      loose: true,
      items: [
        <>Found performance-management opportunities in customer feedback and <b>ran design-thinking workshops with the CEO, CTO and team</b>, then designed and shipped Diary Notes, Private Notes and Performance Improvement Plans in React.</>,
        "Built Goal Templates in React from customer feedback. Customers and the Customer Success team praised the time it saved.",
        <>Rebuilt the Documents tab in React, and it became <b>one of the platform's most-used features</b>.</>,
        "Rebuilt legacy PHP frontend pages as a React and TypeScript single-page application, removing the 2–3 s full page loads between pages.",
        "Migrated legacy product features to a new GraphQL API and contributed endpoints to the public REST API.",
        "Shaped frontend architecture across 4+ product domains (shared Redux state patterns, routing and component conventions), reducing duplicated UI code across teams, and wrote unit, integration and end-to-end tests (Jest, Cypress).",
      ],
    },
  },
  {
    title: "Software Developer",
    org: "Smarte",
    date: "Mar 2018 - Aug 2018",
    tail: 0,
    list: {
      variant: "default",
      loose: true,
      items: [
        <>Joined the <b>Toyota Universal Street Games</b> platform mid-build, got up to speed on the Vue.js codebase quickly, and shipped features. The client gave excellent feedback.</>,
        "Developed a Vue client dashboard for viewing and editing back end data, and redesigned a client project under a tight deadline.",
      ],
    },
  },
  {
    title: "Earlier Experience",
    org: "EatCool · EONIQ & Busicat",
    date: "Dec 2015 - Jun 2017",
    tail: 34,
    list: {
      variant: "default",
      loose: true,
      items: [
        <><b>Designer & Developer, EatCool:</b> designed POS systems and digital menu interfaces, and developed client websites.</>,
        <><b>UI & UX Design Intern, EONIQ & Busicat:</b> researched competitors and designed UI/UX and icons for a web and mobile watch-design editor, used in an <b>Indiegogo</b> campaign that reached <b>100% funding within 1.5 hours.</b></>,
      ],
    },
  },
];

const PERSONAL_PROJECT: ResumeEntry = {
  title: "Wedding Invitation & Event App",
  org: "React · TypeScript · Firebase · Claude Code",
  demos: {
    heading: "Live mobile-first demos",
    links: [
      { href: "https://wyvlvivian.web.app/wedding-invitation", text: "Invitation demo" },
      { href: "https://wyvlvivian.web.app/wedding-event-app", text: "Event app demo" },
    ],
  },
  tail: 14,
  list: {
    variant: "default",
    loose: true,
    items: [
      <>Independently took a mobile-first product from idea to production: concept, UX, Procreate illustrations, React/TypeScript frontend and <b>Firebase backend</b>.</>,
      <>Built <b>real-time</b> features on Firebase: photo sharing, a digital check-in board, social interactions and voting.</>,
      "Used Claude Code for spec-driven development, defining requirements, acceptance criteria and types before implementation, then reviewing the generated code. This let me ship fast while staying in control of quality.",
    ],
  },
};

const MASTERS: ResumeEntry = {
  title: "Master of Information Technology",
  org: "Queensland University of Technology",
  date: "2016 - 2018",
  tail: 3,
  major: "Computer Science",
  list: { variant: "edu", items: ["Dean List Student", "Graduated with Distinction GPA 6.375 / 7"] },
};

const bachelors = (tail?: number): ResumeEntry => ({
  title: "Bachelor of Creative Industries",
  org: "Queensland University of Technology",
  date: "2014 - 2016",
  tail,
  major: "Interactive & Visual Design",
  list: { variant: "edu", items: ["Graduated with Distinction GPA 5.750 / 7"] },
});

// Referee contact details are private: they live in the gitignored references.local.ts
// (shape: references.example.ts) and reach the app only through the dev server — see
// localReferences() in vite.config.ts. Production builds, and clones without the file,
// get [] and the referee resume simply has no References section.
const REFERENCES = LOCAL_REFERENCES as readonly ResumeEntry[];

// ---------- Sheets ----------

const PAGE_1: ResumeSheetLayout = {
  className: "phone:pt-10! phone:pb-7!",
  blobs: [
    { tone: "hero", className: "-top-[130px] -right-[60px] size-[430px] phone:-top-[110px] phone:-right-[110px] phone:size-[300px] safari-print:-right-[21px]" },
    { tone: "teal", className: "top-[700px] -left-[190px] size-[520px] phone:hidden safari-print:top-[610px]" },
  ],
  screenTail: 27,
  blocks: [
    { kind: "hero" },
    { kind: "heading", heading: "Skills", className: "mt-[10px]" },
    { kind: "skills" },
    { kind: "heading", heading: "Experience", className: "mt-[18px] mb-2" },
    { kind: "entries", entries: [ENTEGY], fill: true, firstPage: true },
  ],
};

const PAGE_2_BLOB = {
  tone: "teal",
  className: "-right-[200px] -bottom-[170px] size-[520px] screen:bottom-0 phone:hidden safari-print:-bottom-[50px]",
} as const;

const PAGE_2: ResumeSheetLayout = {
  className: "pt-[55px] screen:pt-3 phone:pt-0! phone:pb-[110px]!",
  blobs: [PAGE_2_BLOB],
  topLine: { height: 50 },
  screenTail: 60,
  blocks: [
    { kind: "entries", entries: PAGE_2_EXPERIENCE, tail: 27, space: 12 },
    { kind: "heading", heading: "Projects", className: "mb-2" },
    { kind: "entries", entries: [PERSONAL_PROJECT] },
    { kind: "heading", heading: "Education", className: "mt-2 mb-2" },
    { kind: "entries", entries: [MASTERS, bachelors()], fill: true, space: 2 },
  ],
};

// Referee: pages 2 and 3 start at the same height as the name on page 1; Education moves to page 3.
const REFEREE_PAGE_2: ResumeSheetLayout = {
  className: "pt-[138px] screen:pt-3 phone:pt-0! phone:pb-0!",
  blobs: [PAGE_2_BLOB],
  topLine: { height: 132 },
  screenTail: 14,
  blocks: [
    { kind: "entries", entries: PAGE_2_EXPERIENCE, tail: 27, space: 12 },
    { kind: "heading", heading: "Projects", className: "mt-[18px] mb-2" },
    { kind: "entries", entries: [PERSONAL_PROJECT], fill: true },
  ],
};

const REFEREE_PAGE_3: ResumeSheetLayout = {
  className: "pt-[138px] screen:pt-2 phone:pt-0! phone:pb-[110px]!",
  blobs: [{ tone: "teal", className: "-bottom-[170px] -left-[190px] size-[520px] screen:hidden" }],
  topLine: { height: 132 },
  screenTail: 60,
  blocks: [
    { kind: "heading", heading: "Education", className: "mb-2" },
    { kind: "entries", entries: [MASTERS, bachelors(20)], space: 2 },
    ...(REFERENCES.length > 0
      ? ([
          { kind: "heading", heading: "References", className: "mt-[26px] mb-2" },
          { kind: "entries", entries: REFERENCES, fill: true, space: 12 },
        ] as const)
      : []),
  ],
};

const DEVELOPER_HEADLINE = "Product Engineer · Full-Stack TypeScript · AI-Native";

const DEVELOPER_SUMMARY = [
  <>Product engineer with 8+ years shipping production web applications end to end in <b>TypeScript, React and Vue</b>. Starts with the customer: runs <b>design-thinking workshops</b> and turns customer and Customer Success feedback into requirements, then builds the solution. Built 6 production visual editors and 3 design systems (2 from scratch), and stepped into <b>product design</b> when the team had no designer.</>,
  <><b>AI-first</b> with Claude Code and spec-driven development: owns the requirements, acceptance criteria and code review, so agents ship faster without lowering engineering standards. Comfortable with ambiguity, and explains technical tradeoffs clearly to <b>non-technical stakeholders</b>.</>,
] as const;

const DEVELOPER_SKILLS = ["languages", "frameworks", "apis", "ai", "testing", "tools", "designSystems", "customer", "analytics"] as const satisfies readonly SkillKey[];

export const RESUME_VARIANTS = {
  developer: {
    headline: DEVELOPER_HEADLINE,
    summary: DEVELOPER_SUMMARY,
    portfolioUrl: "https://wyvlvivian.web.app/",
    skillsOrder: DEVELOPER_SKILLS,
    sheets: [PAGE_1, PAGE_2],
  },
  designer: {
    summary: [
      <>Senior UI/UX Designer and design engineer with 8+ years across <b>B2B product design and frontend</b>, including 5 years designing and building Entegy's event platform. Created <b>3 design systems</b> (2 from scratch) and 6 production visual editors, taking work from concept to polished, <b>production-ready </b> UI.</>,
      <>Sets the standards others build from: <b>design tokens, component libraries and guidelines </b>that help developers make consistent design decisions with less reliance on dedicated designers. Facilitates <b>design thinking </b>sessions with leadership, turns customer feedback and <b>user research</b> into product direction, and uses <b>Claude Code</b> with spec-driven development to move fast without lowering quality.</>,
    ],
    portfolioUrl: "https://wyvlvivian.web.app/design",
    skillsOrder: ["designSystems", "customer", "languages", "frameworks", "apis", "ai", "testing", "tools", "analytics"],
    sheets: [PAGE_1, PAGE_2],
  },
  referee: {
    headline: DEVELOPER_HEADLINE,
    summary: DEVELOPER_SUMMARY,
    portfolioUrl: "https://wyvlvivian.web.app/",
    skillsOrder: DEVELOPER_SKILLS,
    sheets: [PAGE_1, REFEREE_PAGE_2, REFEREE_PAGE_3],
  },
} as const satisfies Record<ResumeVariant, ResumeVariantConfig>;
