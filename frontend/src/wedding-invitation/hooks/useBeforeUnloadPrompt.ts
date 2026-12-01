import { useEffect } from "react";

// While active, the browser asks "Leave site? Changes you made may not be saved." on reload or close.
export default function useBeforeUnloadPrompt(active: boolean) {
  useEffect(() => {
    if (!active) {
      return;
    }

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [active]);
}
