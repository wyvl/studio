import { useRef } from "react";
import ResumeSheet from "./components/ResumeSheet";
import PrintFab from "./components/PrintFab";
import useDocumentMeta from "../shared/site/hooks/useDocumentMeta";
import usePrintPageRule from "./hooks/usePrintPageRule";
import useResumeZoom from "./hooks/useResumeZoom";
import { RESUME_VARIANTS } from "./data/resume";
import type { ResumeVariant } from "../shared/site/routes";

type ResumePageProps = { variant: ResumeVariant };

export default function ResumePage({ variant }: ResumePageProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const config = RESUME_VARIANTS[variant];

  useDocumentMeta("resume", variant, "Vivian Lee — Resume");
  usePrintPageRule();
  useResumeZoom(rootRef);

  return (
    <div ref={rootRef} className="font-resume leading-[normal] text-ink-soft antialiased">
      {config.sheets.map((sheet, i) => (
        <ResumeSheet key={i} index={i} last={i === config.sheets.length - 1} layout={sheet} config={config} />
      ))}
      <PrintFab />
    </div>
  );
}
