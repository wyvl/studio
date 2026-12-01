import { useEffect, useMemo, useRef } from "react";
import useCurrentUser from "./hooks/useCurrentUser";
import usePrizes from "./hooks/usePrizes";
import PrizeSection from "./components/prizes/PrizeSection";
import LoadingState from "../shared/wedding/components/LoadingState";

interface PrizePageProps {
  // Bumped by the parent when the Prize tab is re-tapped, to force a refetch.
  refreshNonce?: number;
}

const PrizePage: React.FC<PrizePageProps> = ({ refreshNonce = 0 }) => {
  const { userId, user } = useCurrentUser();
  const isOrganizer = (user?.permissions ?? []).includes("canAnnouncePrize");
  const { prizes, loading, error, refetch } = usePrizes(userId ?? undefined);

  // Every post the caller has nominated for any prize, so each nominee's prize
  // icon renders filled even under a different prize's section.
  const nominatedPostIds = useMemo(
    () => new Set(prizes.flatMap((p) => p.callerVotedPhotoPostIds)),
    [prizes]
  );

  // Re-tapping the Prize tab while it's already open bumps refreshNonce; refetch
  // in that case (the initial load is handled by usePrizes itself).
  const isFirstRun = useRef(true);
  useEffect(() => {
    if (isFirstRun.current) {
      isFirstRun.current = false;
      return;
    }
    void refetch();
  }, [refreshNonce, refetch]);

  // Covers both the first load and a re-tap refresh (refetch clears nothing, but
  // usePrizes flips loading on) so the same spinner shows in both cases.
  if (loading) {
    return (
      <div className="p-24 text-center">
        <LoadingState isColored />
      </div>
    );
  }

  if (error && prizes.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-center">
        <p className="text-sm text-gray-500">Couldn't load prizes.</p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="rounded-full bg-gray-800 px-4 py-1.5 text-sm text-white"
        >
          Retry
        </button>
      </div>
    );
  }

  if (prizes.length === 0) {
    return <p className="py-16 text-center text-sm text-gray-400">Prizes coming soon.</p>;
  }

  return (
    <div className="pb-8">
      {prizes.map((prize) => (
        <PrizeSection
          key={prize.id}
          prize={prize}
          nominatedPostIds={nominatedPostIds}
          callerUserID={userId ?? undefined}
          callerPermissions={user?.permissions ?? []}
          isOrganizer={isOrganizer}
          onPostChanged={() => void refetch()}
          onWinnerAnnounced={() => void refetch()}
        />
      ))}
    </div>
  );
};

export default PrizePage;
