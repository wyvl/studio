import { cx } from "../utils/cx";
import Icon from "./Icon";
import type { IconName } from "./icons";

export type ButtonVariant = "fab";

export type ButtonProps = {
  variant: ButtonVariant;
  icon?: IconName;
  onClick: () => void;
  "aria-label"?: string;
  className?: string;          // layout (incl. position — fixed/relative, which the hover fill needs) + visibility state
  children: string;
};

const VARIANTS = {
  // was .print-fab / .print-fab::before / :hover / :focus-visible
  fab: "inline-flex h-11 cursor-pointer items-center gap-2 rounded-[22px] border-[1.6px] border-transparent pl-[15px] pr-[18px] font-resume text-[13px] leading-none font-semibold tracking-[0.3px] text-icon-ink gradient-ring gradient-hover [transition:opacity_.2s_ease,translate_.2s_ease,color_.4s_ease-in-out] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[#8a8aa0]",
} as const satisfies Record<ButtonVariant, string>;

export default function Button({ variant, icon, onClick, className, children, ...rest }: ButtonProps) {
  return (
    <button type="button" className={cx(VARIANTS[variant], className)} onClick={onClick} aria-label={rest["aria-label"]}>
      {icon && <Icon name={icon} size={variant} />}
      {children}
    </button>
  );
}
