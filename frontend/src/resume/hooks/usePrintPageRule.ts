import { useEffect } from "react";

// @page can't be scoped by a selector, so it only exists while a resume is mounted —
// otherwise it would change how the portfolio prints after visiting a resume in the same tab.
export default function usePrintPageRule() {
  useEffect(() => {
    const style = document.createElement("style");
    style.textContent = "@page{size:A4;margin:0}";
    document.head.appendChild(style);
    return () => style.remove();
  }, []);
}
