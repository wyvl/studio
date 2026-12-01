import { cx } from "../utils/cx";

export type LineProps =
  | { orientation: "vertical"; variant: "timeline"; top: number; height: number; className?: string }  // .vline
  | { orientation: "vertical"; variant: "entry" }                                                       // .seg
  | { orientation: "vertical"; variant: "mobile" }                                                      // .page::before (phones)
  | { orientation: "horizontal"; variant: "section" };                                                  // .bar

// The resume's timeline and section rules. All decorative.
export default function Line(props: LineProps) {
  switch (props.variant) {
    case "timeline":
      // was .vline — x = --line-x (262.5px) − .75px. className carries only per-sheet visibility/print shifts.
      return (
        <span
          aria-hidden="true"
          className={cx("absolute left-[261.75px] w-[1.5px] bg-line phone:hidden", props.className)}
          style={{ top: props.top, height: props.height }}
        />
      );
    case "entry":
      // was .seg — runs past the entry text down to the next entry
      return <span aria-hidden="true" className="mt-[9px] mr-[4.75px] min-h-2 w-[1.5px] flex-1 bg-line phone:hidden" />;
    case "mobile":
      // was .page::before on phones — one continuous timeline down the left
      return <span aria-hidden="true" className="absolute inset-y-0 left-[27.25px] hidden w-[1.5px] bg-line phone:block" />;
    case "section":
      // was .bar + ::before (thin grey rule) + ::after (gradient accent)
      return (
        <span aria-hidden="true" className="relative block h-[3px] w-[calc(100%-2px)] phone:mt-2.5 phone:w-full">
          <span className="absolute inset-x-0 top-[0.75px] h-[1.5px] bg-line" />
          <span className="absolute top-0 left-0 h-[3px] w-[150px] rounded-[2px] bg-linear-to-r from-blob-purple via-blob-blue to-blob-cyan phone:w-[120px]" />
        </span>
      );
  }
}
