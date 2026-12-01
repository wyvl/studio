import type { CSSProperties } from "react";
import DotList from "../../shared/site/components/DotList";
import Line from "../../shared/site/components/Line";
import Text from "../../shared/site/components/Text";
import { cx } from "../../shared/site/utils/cx";
import type { ResumeEntry } from "../data/resume";
import { LEFT, ROW } from "../data/layout";

type EntryProps = {
  entry: ResumeEntry;
  first: boolean;        // first in its group: no gap above
  stretch: boolean;      // last entry of a .fill group: its timeline runs to the sheet bottom
  firstPage: boolean;
};

// was .row.entry — title/org/date and the timeline segment on the left, the body on the right
export default function Entry({ entry, first, stretch, firstPage }: EntryProps) {
  const bodyStyle = entry.tail === undefined ? undefined : ({ "--tail": `${entry.tail}px` } as CSSProperties);
  return (
    <article className={cx(ROW, !first && "mt-[var(--space,12px)] phone:mt-7!", stretch && "flex-1")}>
      <div
        className={cx(
          LEFT,
          // phones: a ring on the timeline for each entry
          "phone:relative phone:mb-2.5 phone:before:absolute phone:before:top-1.5 phone:before:-left-[25px] phone:before:size-2.5 phone:before:rounded-full phone:before:border-2 phone:before:border-blob-purple phone:before:bg-white phone:before:content-['']",
        )}
      >
        <Text variant="entryTitle">{entry.title}</Text>
        <Text variant="entryOrg">{entry.org}</Text>
        {entry.date && <Text variant="entryDate">{entry.date}</Text>}
        {entry.demos && (
          <>
            <Text variant="demosHeading" className="mt-[15px] phone:mt-2.5">{entry.demos.heading}</Text>
            {entry.demos.links.map((link) => (
              <Text key={link.href} variant="demoLink" isLink external href={link.href}>{link.text}</Text>
            ))}
          </>
        )}
        <Line orientation="vertical" variant="entry" />
      </div>
      <div className={cx("pb-[var(--tail,0px)] phone:pb-0!", stretch && "screen:pb-(--screen-tail)")} style={bodyStyle}>
        {entry.major && <Text variant="eduMajor" className="phone:mb-1">{entry.major}</Text>}
        {entry.list && <DotList {...entry.list} className={firstPage ? "mr-5 phone:mr-0" : "-mr-[13px] phone:mr-0"} />}
        {entry.references && (
          <ul>
            {entry.references.map((ref) => (
              <Text key={ref.label} variant="refContact">
                <Text variant="refLabel">{ref.label}</Text>
                <Text variant="resumeLink" isLink href={ref.href}>{ref.text}</Text>
              </Text>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}
