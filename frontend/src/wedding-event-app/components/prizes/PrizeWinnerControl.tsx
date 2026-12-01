import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Megaphone, X } from "lucide-react";
import { announcePrizeWinner } from "../../utils/prizes";
import { ResolvedPrize } from "../../hooks/usePrizes";
import CachedImage from "../common/CachedImage";

interface PrizeWinnerControlProps {
  prize: ResolvedPrize;
  callerUserID: string;
  onAnnounced: () => void;
}

const PrizeWinnerControl: React.FC<PrizeWinnerControlProps> = ({
  prize,
  callerUserID,
  onAnnounced,
}) => {
  const [open, setOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  // Winner-eligible set: nominees whose voteCount is among the top 10 distinct
  // vote-count values (dense rank <= 10; boundary ties all included).
  const eligible = useMemo(() => {
    const withVotes = prize.nominees.filter((n) => n.voteCount > 0 && n.post);
    const distinct = [...new Set(withVotes.map((n) => n.voteCount))].sort((a, b) => b - a);
    if (distinct.length === 0) return [];
    const threshold = distinct.length >= 10 ? distinct[9] : distinct[distinct.length - 1];
    return withVotes.filter((n) => n.voteCount >= threshold);
  }, [prize.nominees]);

  const openSheet = () => {
    setSelectedId(eligible[0]?.post?.id ?? null);
    setMessage(null);
    setOpen(true);
  };

  const confirm = async () => {
    if (!selectedId) return;
    setBusy(true);
    setMessage(null);
    try {
      await announcePrizeWinner({ callerUserID, prizeId: prize.id, photoPostId: selectedId });
      setOpen(false);
      onAnnounced();
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === "NOT_ELIGIBLE") {
        setMessage("That photo is no longer eligible — pick again.");
      } else if (code === "ALREADY_ANNOUNCED") {
        setMessage("This prize was just announced.");
      } else {
        setMessage(err instanceof Error ? err.message : "Couldn't announce the winner.");
      }
      onAnnounced();
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={openSheet}
        disabled={eligible.length === 0}
        aria-label={eligible.length === 0 ? "No votes yet" : "Announce winner"}
        title={eligible.length === 0 ? "No votes yet" : "Announce winner"}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-500 text-white shadow-sm disabled:opacity-40"
      >
        <Megaphone size={18} />
      </button>

      {open &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-end justify-center bg-black/20 sm:items-center"
            role="dialog"
            aria-modal="true"
            onClick={() => !busy && setOpen(false)}
          >
            <div
              className="w-full rounded-t-2xl bg-white font-['Outfit'] text-gray-700 shadow-xl sm:max-w-sm sm:rounded-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-5 pt-5">
                <h3 className="font-medium">Announce {prize.name} winner</h3>
                <button type="button" onClick={() => !busy && setOpen(false)} aria-label="Close">
                  <X size={22} />
                </button>
              </div>

              <div className="max-h-[55vh] space-y-2 overflow-y-auto px-5 py-4">
                {eligible.map((n) => {
                  const id = n.post!.id;
                  return (
                    <label
                      key={id}
                      className={`flex items-center gap-3 rounded-lg border p-2 ${
                        selectedId === id ? "border-amber-400 bg-amber-50" : "border-gray-200"
                      }`}
                    >
                      <input
                        type="radio"
                        name="prize-winner"
                        checked={selectedId === id}
                        onChange={() => setSelectedId(id)}
                      />
                      {n.post!.baseUrl && (
                        <CachedImage
                          mediaItemId={n.post!.mediaItemId}
                          baseUrl={n.post!.baseUrl}
                          suffix="=w200"
                          alt=""
                          wrapperClassName="h-12 w-12 shrink-0 rounded"
                          className="h-full w-full object-cover"
                        />
                      )}
                      <span className="text-sm">
                        {n.voteCount} {n.voteCount === 1 ? "vote" : "votes"}
                      </span>
                    </label>
                  );
                })}
              </div>

              {message && <p className="px-5 text-xs text-red-500">{message}</p>}

              <div className="flex items-center gap-2 px-5 pb-5 pt-3">
                <button
                  type="button"
                  onClick={() => !busy && setOpen(false)}
                  className="rounded-full border border-gray-200 px-4 py-1.5 text-sm text-gray-500"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirm}
                  disabled={busy || !selectedId}
                  className="flex-auto rounded-full bg-amber-500 py-1.5 text-sm font-medium text-white disabled:opacity-60"
                >
                  {busy ? "Announcing…" : "Confirm winner"}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

export default PrizeWinnerControl;
