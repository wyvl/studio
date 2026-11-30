import { useCallback, useEffect, useState } from "react";
import { fetchPrizes } from "../utils/prizes";

// Page-local hook: just the set of photoPostIds the caller has nominated for at
// least one prize. Drives the "nominated" fill on each <Post>'s prize icon in the
// feed and gallery, where the full usePrizes hook (which also resolves nominee
// media) would be overkill. No-ops for a signed-out caller.
export default function useCallerNominations(callerUserID?: string) {
  const [nominatedPostIds, setNominatedPostIds] = useState<Set<string>>(new Set());

  const load = useCallback(async () => {
    if (!callerUserID) {
      setNominatedPostIds(new Set());
      return;
    }
    try {
      const { prizes } = await fetchPrizes(callerUserID);
      setNominatedPostIds(new Set(prizes.flatMap((p) => p.callerVotedPhotoPostIds)));
    } catch (err) {
      // A failed load just leaves every icon in its default (un-nominated) state.
      console.error(err);
    }
  }, [callerUserID]);

  useEffect(() => {
    void load();
  }, [load]);

  return { nominatedPostIds, refetch: load };
}
