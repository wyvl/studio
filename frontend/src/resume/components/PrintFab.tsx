import Button from "../../shared/site/components/Button";
import { cx } from "../../shared/site/components/cx";
import useScrollPast from "../hooks/useScrollPast";

// Floating Print button (screen only): bottom-right on small screens, just right of the sheet on wide ones.
export default function PrintFab() {
  const shown = useScrollPast(120);
  return (
    <Button
      variant="fab"
      icon="print"
      aria-label="Print resume"
      onClick={() => window.print()}
      className={cx(
        "fixed right-6 bottom-6 z-10 fab:right-auto fab:left-[calc(50%+397px)] print:hidden!",
        shown ? "pointer-events-auto translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0",
      )}
    >
      Print
    </Button>
  );
}
