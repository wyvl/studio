import { useState } from "react";
import useDemoReset from "../hooks/useDemoReset";

// Profile-tab card explaining demo mode, with a confirm-guarded reset.
const DemoModeCard: React.FC = () => {
  const { resetting, error, reset } = useDemoReset();
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="mx-auto mt-10 mb-28 max-w-sm rounded-2xl border border-sky-100 bg-white/90 shadow-sm px-5 py-6 text-center">
      <p className="text-base font-semibold text-sky-700">Demo mode</p>
      <p className="text-sm text-gray-500 mt-1">Everything is stored only in this browser.</p>

      {confirming ? (
        <div className="mt-4">
          <p className="text-sm text-gray-600">
            This deletes everything you've added in this browser and restores the sample content.
          </p>
          <div className="mt-3 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => setConfirming(false)}
              disabled={resetting}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-500 hover:bg-gray-50 disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void reset()}
              disabled={resetting}
              className="rounded-lg bg-rose-500 px-4 py-2 text-sm text-white hover:bg-rose-600 disabled:opacity-60"
            >
              {resetting ? "Resetting…" : "Reset"}
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="mt-4 rounded-lg bg-sky-500 px-4 py-2 text-sm text-white hover:bg-sky-600"
        >
          Reset demo data
        </button>
      )}

      {error && <p className="text-xs text-rose-600 mt-3">{error}</p>}
    </div>
  );
};

export default DemoModeCard;
