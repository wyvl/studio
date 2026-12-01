import PillList from "../../shared/site/components/Pill";
import Text from "../../shared/site/components/Text";
import { cx } from "../../shared/site/utils/cx";
import { SKILLS, type SkillKey } from "../data/resume";
import { LEFT, ROW } from "../data/layout";

// was .skills / .skill-row
export default function SkillsBlock({ order }: { order: readonly SkillKey[] }) {
  return (
    <div className="mt-[7px] phone:mt-0">
      {order.map((key) => (
        <div key={key} className={cx(ROW, "items-start pb-[9.3px] phone:pb-4")}>
          <Text variant="skillLabel" className={cx(LEFT, "phone:mb-[7px]")}>{SKILLS[key].label}</Text>
          <PillList variant="skillTag" items={SKILLS[key].tags} className="-mr-2.5 phone:mr-0" />
        </div>
      ))}
    </div>
  );
}
