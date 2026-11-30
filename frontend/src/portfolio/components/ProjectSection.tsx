import GradientBlob from "../../shared/site/components/GradientBlob";
import PillList from "../../shared/site/components/Pill";
import Screenshot from "./Screenshot";
import Satellites from "./Satellites";
import Text from "../../shared/site/components/Text";
import type { CSSVars } from "../../shared/site/components/reveal";
import type { Project } from "../data/projects";

// Desktop: everything is absolutely placed at its Figma coordinates (inline left/top/width).
// Phones (max-desk): chips + text stack, and the shots become a collage scaled to the column
// width via the --mx/--my/--mw/--mz vars (cqw units).
const COLLAGE =
  "max-desk:left-[calc(var(--mx)*1cqw)]! max-desk:top-[calc(var(--my)*1cqw)]! max-desk:w-[calc(var(--mw)*1cqw)]!";
const STACKED = "max-desk:relative max-desk:top-auto! max-desk:left-auto! max-desk:w-auto!";

// showSatellites: /new at ≥ 1024px; tabIndex -1 lets an "I believe" card link move focus here (docs/designs/2026-11-29-portfolio-folder-spill-belief-links-satellites.md).
export default function ProjectSection({ project, first, showSatellites = false }: { project: Project; first: boolean; showSatellites?: boolean }) {
  const { chips, desc } = project;
  return (
    <section
      id={project.id}
      data-reveal="sec"
      tabIndex={-1}
      className={`sec absolute focus:outline-none left-0 top-(--top) h-(--h) w-[1287px] max-desk:relative max-desk:top-auto max-desk:h-auto max-desk:w-auto max-desk:@container ${first ? "max-desk:pt-10" : "max-desk:pt-[150px]"}`}
      style={{ "--top": `${project.top}px`, "--h": `${project.height}px`, "--mh": project.mobileHeight } as CSSVars}
    >
      <GradientBlob
        kind="css"
        tone="teal"
        reveal={{ scope: "section" }}
        style={{ left: project.blob.left, top: project.blob.top }}
        className="size-[760px] max-desk:top-auto! max-desk:bottom-0 max-desk:-left-[10cqw]! max-desk:size-[120cqw]"
      />
      {/* heading, then the chips, then the description (owner, 2026-11-30) */}
      <div
        data-reveal="item"
        className={`rv absolute z-2 text-right ${STACKED} max-desk:text-left`}
        style={{ "--d": `${desc.delay}ms`, left: desc.left, top: chips.top, width: desc.w } as CSSVars}
      >
        <Text variant="projectTitle" className="mb-2.5 max-desk:mb-2">{desc.title}</Text>
        <PillList variant="projectChip" items={chips.tags} className="mb-[18px] max-desk:mb-3.5" />
        {desc.body.map((paragraph, i) => (
          <Text key={i} variant="projectBody" className={i === 0 ? "" : "mt-[22px] max-desk:mt-3"}>{paragraph}</Text>
        ))}
        <Text variant="projectRole" className="mt-[22px] max-desk:mt-4">{desc.role}</Text>
      </div>
      <div className="max-desk:relative max-desk:mt-8 max-desk:h-[calc(var(--mh)*1cqw)]">
        {project.items.map((item) =>
          item.kind === "shot" ? (
            <Screenshot
              key={item.src}
              frame="plain"
              src={item.src}
              alt={item.alt}
              width={item.width}
              height={item.height}
              crop={item.crop}
              loading="lazy"
              decoding="async"
              reveal={{ scope: "section", delay: item.delay }}
              className={`absolute z-1 ${COLLAGE} max-desk:z-(--mz)!`}
              style={{ "--mx": item.mx, "--my": item.my, "--mw": item.mw, "--mz": item.mz, left: item.left, top: item.top, width: item.w } as CSSVars}
            />
          ) : (
            <Text
              key={`${item.left}-${item.top}`}
              variant="projectLabel"
              reveal={{ scope: "section", fade: true, delay: item.delay }}
              className={`absolute z-1 ${COLLAGE} max-desk:z-0! max-desk:text-left!`}
              style={{ "--mx": item.mx, "--my": item.my, "--mw": item.mw, left: item.left, top: item.top, width: item.w, textAlign: item.align } as CSSVars}
            >
              {item.text}
            </Text>
          ),
        )}
      </div>
      {showSatellites && project.satellites?.length ? <Satellites items={project.satellites} /> : null}
    </section>
  );
}
