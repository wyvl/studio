import useDemoBootstrap from "../hooks/useDemoBootstrap";
import LoadingState from "../../components/LoadingState";

interface DemoBootstrapGateProps {
  children: React.ReactNode;
}

// Holds the app back until the local demo data exists, seeding it on first run.
const DemoBootstrapGate: React.FC<DemoBootstrapGateProps> = ({ children }) => {
  const { status, error, retry } = useDemoBootstrap();

  if (status === "ready") {
    return <>{children}</>;
  }

  // A returning visit is just an IndexedDB open - render nothing rather than flash a splash.
  if (status === "checking") {
    return null;
  }

  return (
    <div className="isloadingWrapper fixed inset-0 flex flex-col items-center justify-center gap-8 px-6">
      {status === "error" ? (
        <div className="max-w-sm rounded-2xl bg-white/90 shadow-[0_8px_24px_rgba(0,0,0,0.2)] px-6 py-8 text-center">
          <p className="text-stone-600 font-serif">
            The demo needs browser storage to run. Try a normal (non-private) window.
          </p>
          {error && <p className="text-xs text-stone-400 mt-3 break-words">{error}</p>}
          <button
            type="button"
            onClick={retry}
            className="mt-6 font-serif rounded-lg bg-stone-500 text-white px-4 py-2 hover:bg-stone-600"
          >
            Retry
          </button>
        </div>
      ) : (
        <LoadingState />
      )}
    </div>
  );
};

export default DemoBootstrapGate;
