import { ICONS, type IconName } from "./icons";

export type IconSize = "nav" | "fab";

export type IconProps =
  | { name: IconName; hasCircle: true; size?: never }        // resume contact: glyph in the gradient-ring circle
  | { name: IconName; hasCircle?: false; size: IconSize };   // bare glyph, sized by where it sits

// was .topbar svg / .print-fab svg
const GLYPH = {
  nav: "inline-block size-[18px] flex-none stroke-2",
  fab: "inline-block size-[17px] flex-none stroke-[2.1]",
} as const satisfies Record<IconSize, string>;

function Glyph({ name, className }: { name: IconName; className: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICONS[name]}
    </svg>
  );
}

export default function Icon(props: IconProps) {
  if (props.hasCircle) {
    // was .contact .ic / .contact .ic svg — the white fill also hides the timeline behind it
    return (
      <span
        aria-hidden="true"
        className="grid size-6 flex-none place-items-center rounded-full border-[1.6px] border-transparent gradient-ring phone:relative phone:z-1 phone:size-7 phone:shadow-[0_0_0_3px_#fff]"
      >
        <Glyph name={props.name} className="size-3 stroke-icon-ink stroke-[3.2] phone:size-3.5" />
      </span>
    );
  }
  return <Glyph name={props.name} className={GLYPH[props.size]} />;
}
