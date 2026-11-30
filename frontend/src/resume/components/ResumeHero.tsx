import IconText from "../../shared/site/components/IconText";
import Line from "../../shared/site/components/Line";
import Text from "../../shared/site/components/Text";
import { contactRows, type ResumeVariantConfig } from "../data/resume";

// was header.hero — name, contact rows hung off the timeline, summary
export default function ResumeHero({ config }: { config: ResumeVariantConfig }) {
  return (
    <header className="relative h-[418px] flex-none phone:static phone:h-auto">
      <Line orientation="vertical" variant="timeline" top={0} height={132} />
      <Text
        variant="resumeName"
        className="absolute top-[129px] left-[183px] phone:relative phone:top-auto phone:left-auto phone:z-1 phone:mb-[22px] phone:-ml-12 phone:bg-[linear-gradient(90deg,#fff_0_56px,transparent_56px)] phone:py-1.5 phone:pl-5"
      >
        <b>Vivian</b>Lee
      </Text>
      <Line orientation="vertical" variant="timeline" top={171} height={247} />

      <ul className="phone:mb-[26px] phone:flex phone:flex-col phone:gap-3">
        {contactRows(config.portfolioUrl).map((row) =>
          row.href ? (
            <IconText key={row.icon} variant="contact" icon={row.icon} caption={row.caption} isLink href={row.href} className={row.top}>
              {row.text}
            </IconText>
          ) : (
            <IconText key={row.icon} variant="contact" icon={row.icon} className={row.top}>{row.text}</IconText>
          ),
        )}
      </ul>

      <div className="absolute top-[190px] left-[290px] w-[452px] phone:static phone:w-auto">
        {config.headline && (
          <Text variant="resumeHeadline" className="mb-[8px] phone:mb-3">{config.headline}</Text>
        )}
        <Text variant="summary">
          <p>{config.summary[0]}</p>
          <p>{config.summary[1]}</p>
        </Text>
      </div>
    </header>
  );
}
