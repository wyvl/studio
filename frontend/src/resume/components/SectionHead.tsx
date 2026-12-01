import Line from "../../shared/site/components/Line";
import Text from "../../shared/site/components/Text";
import { cx } from "../../shared/site/utils/cx";
import type { SectionHeading } from "../data/resume";
import { LEFT, ROW } from "../data/layout";

type SectionHeadProps = { heading: SectionHeading; className: string };

// was .row.sec-head — heading in the left column, gradient rule in the right.
// On phones the heading sits on a white band that breaks the timeline.
export default function SectionHead({ heading, className }: SectionHeadProps) {
  return (
    <div
      className={cx(
        ROW,
        "items-center phone:relative phone:z-1 phone:mt-[34px]! phone:mr-0! phone:mb-4! phone:-ml-12! phone:bg-white phone:pt-1.5 phone:pb-1 phone:pl-5",
        className,
      )}
    >
      <div className={LEFT}>
        <Text variant="sectionHeading">{heading}</Text>
      </div>
      <Line orientation="horizontal" variant="section" />
    </div>
  );
}
