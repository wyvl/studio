import type { CSSProperties } from "react";
import GradientBlob from "../../shared/site/components/GradientBlob";
import Line from "../../shared/site/components/Line";
import Text from "../../shared/site/components/Text";
import { cx } from "../../shared/site/components/cx";
import type { ResumeSheetLayout, ResumeVariantConfig } from "../data/resume";
import Entry from "./Entry";
import ResumeHero from "./ResumeHero";
import SectionHead from "./SectionHead";
import SkillsBlock from "./SkillsBlock";

type ResumeSheetProps = {
  index: number;
  last: boolean;
  layout: ResumeSheetLayout;
  config: ResumeVariantConfig;
};

// was section.page — a fixed A4 sheet in print; on screen the sheets join into one continuous page.
const SHEET =
  "relative isolate mx-auto mb-8 flex h-[1123px] w-[794px] flex-col overflow-hidden bg-white shadow-[0_2px_16px_rgba(0,0,0,.08)] " +
  "screen:mb-0 screen:h-auto screen:overflow-visible screen:bg-transparent screen:shadow-none " +
  "phone:w-auto phone:pr-5 phone:pl-12 " +
  "print:m-0! print:break-inside-avoid print:shadow-none! print:[zoom:1]! " +
  "safari-print:w-[872px] safari-print:px-[39px]";

export default function ResumeSheet({ index, last, layout, config }: ResumeSheetProps) {
  return (
    <section
      data-sheet
      className={cx(SHEET, last ? "print:break-after-auto" : "print:break-after-page", layout.className)}
      style={{ "--screen-tail": `${layout.screenTail}px` } as CSSProperties}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-1 overflow-visible">
        {layout.blobs.map((blob) => (
          <GradientBlob key={blob.tone} kind="image" tone={blob.tone} className={blob.className} />
        ))}
      </div>
      <Line orientation="vertical" variant="mobile" />
      {index === 0 && (
        <Text variant="resumeTagline" aria-hidden className="absolute top-[46px] right-[58px] phone:hidden safari-print:right-[97px]">
          DESIGN<br />+ENGINEERING
        </Text>
      )}
      {layout.topLine && (
        <Line orientation="vertical" variant="timeline" top={0} height={layout.topLine.height} className="screen:hidden safari-print:ml-[39px]" />
      )}

      {layout.blocks.map((block, i) => {
        switch (block.kind) {
          case "hero":
            return <ResumeHero key={i} config={config} />;
          case "heading":
            return <SectionHead key={i} heading={block.heading} className={block.className} />;
          case "skills":
            return <SkillsBlock key={i} order={config.skillsOrder} />;
          case "entries": {
            const vars = {
              ...(block.space !== undefined && { "--space": `${block.space}px` }),
              ...(block.tail !== undefined && { "--tail": `${block.tail}px` }),
            } as CSSProperties;
            return (
              <div key={i} className={block.fill ? "flex flex-1 flex-col" : undefined} style={vars}>
                {block.entries.map((entry, j) => (
                  <Entry
                    key={j}
                    entry={entry}
                    first={j === 0}
                    stretch={!!block.fill && j === block.entries.length - 1}
                    firstPage={!!block.firstPage}
                  />
                ))}
              </div>
            );
          }
        }
      })}

      <Text variant="pageNumber" className="absolute top-[1056px] left-[727px] screen:hidden safari-print:left-[766px]">
        {String(index + 1)}
      </Text>
    </section>
  );
}
