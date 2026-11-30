import { useCallback, useEffect, useState } from "react";
import { castPrizeVote, fetchPrizes } from "../utils/prizes";

export interface PrizeVoteRow {
  id: string;
  name: string;
  header: string | null;
  description: string | null;
  announced: boolean;
  isWinnerOfThisPost: boolean;
  checked: boolean;
}

// Drives the "Nominate this photo" sheet inside <Post>: one independent checkbox row
// per prize. Shape follows useComments.
export default function usePrizeVote(photoPostId: string | null, callerUserID?: string) {
  const [prizes, setPrizes] = useState<PrizeVoteRow[]>([]);
  const [loading, setLoading] = useState(Boolean(photoPostId));
  const [error, setError] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<Set<string>>(new Set());
  const [changed, setChanged] = useState(false);

  useEffect(() => {
    if (!photoPostId) {
      setPrizes([]);
      setLoading(false);
      setError({});
      setChanged(false);
      return;
    }

    setLoading(true);
    setError({});
    setChanged(false);
    fetchPrizes(callerUserID)
      .then(({ prizes: raw }) => {
        setPrizes(
          raw.map((p) => ({
            id: p.id,
            name: p.name,
            header: p.header,
            description: p.description,
            announced: p.announced,
            isWinnerOfThisPost: p.winnerPostId === photoPostId,
            checked: p.callerVotedPhotoPostIds.includes(photoPostId),
          }))
        );
      })
      .catch((err: unknown) => {
        console.error(err);
        setError({ _load: err instanceof Error ? err.message : "Couldn't load prizes" });
      })
      .finally(() => setLoading(false));
  }, [photoPostId, callerUserID]);

  const toggle = useCallback(
    async (prizeId: string): Promise<"voted" | "unvoted" | null> => {
      if (!photoPostId || !callerUserID) return null;
      const row = prizes.find((p) => p.id === prizeId);
      if (!row || row.announced || saving.has(prizeId)) return null;

      const next = !row.checked;
      setPrizes((prev) => prev.map((p) => (p.id === prizeId ? { ...p, checked: next } : p)));
      setSaving((prev) => new Set(prev).add(prizeId));
      setError((prev) => {
        const n = { ...prev };
        delete n[prizeId];
        return n;
      });

      try {
        const result = await castPrizeVote({ callerUserID, prizeId, photoPostId });
        setPrizes((prev) =>
          prev.map((p) => (p.id === prizeId ? { ...p, checked: result.voted } : p))
        );
        setChanged(true);
        return result.voted ? "voted" : "unvoted";
      } catch (err: unknown) {
        const code = (err as { code?: string })?.code;
        if (code === "PRIZE_ANNOUNCED") {
          setPrizes((prev) =>
            prev.map((p) =>
              p.id === prizeId ? { ...p, announced: true, checked: row.checked } : p
            )
          );
          setError((prev) => ({ ...prev, [prizeId]: "Voting for this prize just closed." }));
        } else {
          setPrizes((prev) =>
            prev.map((p) => (p.id === prizeId ? { ...p, checked: row.checked } : p))
          );
          setError((prev) => ({ ...prev, [prizeId]: "Couldn't save your vote. Try again." }));
        }
      } finally {
        setSaving((prev) => {
          const n = new Set(prev);
          n.delete(prizeId);
          return n;
        });
      }
      return null;
    },
    [photoPostId, callerUserID, prizes, saving]
  );

  return { prizes, loading, error, saving, changed, toggle };
}
