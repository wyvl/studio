import { useCallback, useState } from "react";
import { resetDemo } from "../bootstrap";

export default function useDemoReset() {
  const [resetting, setResetting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reset = useCallback(async () => {
    setResetting(true);
    setError(null);
    try {
      await resetDemo();
      window.location.reload();
    } catch (err) {
      console.error("Demo reset failed:", err);
      setError(err instanceof Error ? err.message : "Failed to reset the demo.");
      setResetting(false);
    }
  }, []);

  return { resetting, error, reset };
}
