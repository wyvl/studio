import { useCallback, useEffect, useState } from "react";
import {
  bootstrapDemo,
  BootstrapProgress,
  isDemoFirstRun,
  markDemoReady,
  resetDemo,
} from "../bootstrap";

export type DemoBootstrapStatus = "checking" | "bootstrapping" | "ready" | "error";

const RESET_QUERY_PARAM = "demoReset";

// Module-level so StrictMode's double effect (or a remount) never double-seeds.
let runPromise: Promise<void> | null = null;
const progressListeners = new Set<(p: BootstrapProgress) => void>();

// `?demoReset=1` wipes local demo data before the first-run check; the param is stripped.
async function consumeResetParam(): Promise<void> {
  const url = new URL(window.location.href);
  if (url.searchParams.get(RESET_QUERY_PARAM) !== "1") return;
  url.searchParams.delete(RESET_QUERY_PARAM);
  window.history.replaceState({}, "", url.toString());
  await resetDemo();
}

function runOnce(): Promise<void> {
  if (!runPromise) {
    const run = (async () => {
      await consumeResetParam();
      if (await isDemoFirstRun()) {
        await bootstrapDemo((p) => progressListeners.forEach((listener) => listener(p)), { wipe: true });
      }
      markDemoReady();
    })();
    runPromise = run;
    run.catch(() => {
      if (runPromise === run) runPromise = null;
    });
  }
  return runPromise;
}

export default function useDemoBootstrap() {
  const [status, setStatus] = useState<DemoBootstrapStatus>("checking");
  const [progress, setProgress] = useState<BootstrapProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const onProgress = (p: BootstrapProgress) => {
      if (cancelled) return;
      setStatus("bootstrapping");
      setProgress(p);
    };
    progressListeners.add(onProgress);

    runOnce()
      .then(() => {
        if (!cancelled) setStatus("ready");
      })
      .catch((err: unknown) => {
        console.error("Demo bootstrap failed:", err);
        if (cancelled) return;
        setError(err instanceof Error ? err.message : String(err));
        setStatus("error");
      });

    return () => {
      cancelled = true;
      progressListeners.delete(onProgress);
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setError(null);
    setProgress(null);
    setStatus("checking");
    setAttempt((n) => n + 1);
  }, []);

  return { status, progress, error, retry };
}
