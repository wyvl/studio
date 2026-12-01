import { useEffect, useRef, useState } from "react";
import { Trophy } from "lucide-react";
import usePrizeVote from "../../hooks/usePrizeVote";
import ConfettiBurst from "./ConfettiBurst";

interface PrizeVotePickerProps {
  photoPostId: string;
  callerUserID: string;
  onVoteChanged?: () => void;
  // Fired whenever the "nominated for at least one prize" state changes, so the
  // caller can keep the post's prize icon in sync while the sheet is open.
  onNominatedChange?: (nominated: boolean) => void;
}

const PrizeVotePicker: React.FC<PrizeVotePickerProps> = ({
  photoPostId,
  callerUserID,
  onVoteChanged,
  onNominatedChange,
}) => {
  const { prizes, loading, error, saving, changed, toggle } = usePrizeVote(
    photoPostId,
    callerUserID
  );

  // Which checkbox is currently playing a confetti blast, keyed so a repeat
  // vote on the same row replays it.
  const [burst, setBurst] = useState<{ prizeId: string; key: number } | null>(null);

  const handleToggle = async (prizeId: string) => {
    const outcome = await toggle(prizeId);
    if (outcome === "voted") setBurst({ prizeId, key: Date.now() });
  };

  // Fire onVoteChanged once, on unmount, if anything actually changed.
  const changedRef = useRef(false);
  useEffect(() => {
    changedRef.current = changed;
  }, [changed]);

  // Report the "nominated for any prize" state up as soon as the rows load and on
  // every toggle, so the post's prize icon fills/empties immediately.
  const onNominatedChangeRef = useRef(onNominatedChange);
  useEffect(() => {
    onNominatedChangeRef.current = onNominatedChange;
  });
  useEffect(() => {
    if (loading) return;
    onNominatedChangeRef.current?.(prizes.some((p) => p.checked));
  }, [prizes, loading]);
  useEffect(
    () => () => {
      if (changedRef.current) onVoteChanged?.();
    },
    [onVoteChanged]
  );

  if (loading) {
    return (
      <div className="flex justify-center py-6">
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-gray-300 border-t-sky-400" />
      </div>
    );
  }

  if (error._load) {
    return <p className="py-6 text-center text-sm text-red-500">{error._load}</p>;
  }

  return (
    <div className="space-y-2 py-1">
      {prizes.map((p) => (
        <div key={p.id} className="rounded-lg border border-gray-100 p-2">
          <label className="flex items-start gap-3">
            <span className="relative mt-1 inline-flex">
              <input
                type="checkbox"
                checked={p.checked}
                disabled={p.announced || saving.has(p.id)}
                onChange={() => handleToggle(p.id)}
              />
              {burst?.prizeId === p.id && (
                <ConfettiBurst
                  key={burst.key}
                  onDone={() =>
                    setBurst((b) => (b?.prizeId === p.id ? null : b))
                  }
                />
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium text-gray-800">{p.name}</span>
              {p.header && <span className="block text-xs text-gray-500">{p.header}</span>}
              {p.description && (
                <span className="block text-xs text-gray-400">{p.description}</span>
              )}
              {p.announced && (
                <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-500">
                  {p.isWinnerOfThisPost && <Trophy size={11} className="text-amber-500" />}
                  Winner announced
                </span>
              )}
            </span>
          </label>
          {error[p.id] && <p className="mt-1 pl-7 text-xs text-red-500">{error[p.id]}</p>}
        </div>
      ))}
    </div>
  );
};

export default PrizeVotePicker;
