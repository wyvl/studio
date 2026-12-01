import type { RefObject } from "react";
import { ORBIT_LABEL } from "../data/hero";
import type { LabelEls, LabelPart } from "../utils/orbitLabel";

type OrbitLabelProps = {
  part: LabelPart;
  uid: string;                       // OrbitLayer's: the label paths are `${uid}-label-fwd` / `-rev` in its <defs>
  parts: readonly string[];
  fontSize: number;
  els: RefObject<LabelEls>;
};

const NBSP = " ";

// The orbit name label (docs/designs/2026-12-02-portfolio-orbit-name-label-companion-taps.md §1): both orientations,
// hidden until useSatellites places them (startOffset) and picks the visible one (opacity). Drawn inside the ring
// part's half-plane clip, so the glyphs change layer exactly where the ring does.
export default function OrbitLabel({ part, uid, parts, fontSize, els }: OrbitLabelProps) {
  const gap = NBSP.repeat(ORBIT_LABEL.partSpaces);
  return (
    <>
      {(["fwd", "rev"] as const).map((o) => (
        <text
          key={o}
          ref={(el) => {
            els.current[`${part}-${o}`].text = el;
          }}
          className="font-sans"
          fill="white"
          fontSize={fontSize}
          opacity={0}
          style={{ letterSpacing: ORBIT_LABEL.letterSpacing }}
        >
          <textPath
            ref={(el) => {
              els.current[`${part}-${o}`].path = el;
            }}
            href={`#${uid}-label-${o}`}
            startOffset={0}
          >
            {parts.map((p, i) => (
              <tspan key={i} fontWeight={ORBIT_LABEL.weight[i]} fillOpacity={ORBIT_LABEL.partOpacity[i]}>
                {i > 0 ? gap + p : p}
              </tspan>
            ))}
          </textPath>
        </text>
      ))}
    </>
  );
}
