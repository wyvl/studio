// Example of references.local.ts (gitignored). Copy this file to references.local.ts and fill
// in real referees to show a References section on /resume/referee. Without it, the section is hidden.
import type { ResumeEntry } from "./resume";

export const REFERENCES: readonly ResumeEntry[] = [
  {
    title: "Referee Name",
    org: "Job Title",
    date: "Company",
    references: [
      { label: "Phone", href: "tel:0400000000", text: "0400 000 000" },
      { label: "Email", href: "mailto:referee@example.com", text: "referee@example.com" },
    ],
  },
];
