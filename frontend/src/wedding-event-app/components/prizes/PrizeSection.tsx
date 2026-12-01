import { useRef, useState } from "react";
import { motion } from "motion/react";
import { Trophy } from "lucide-react";
import { ResolvedPrize } from "../../hooks/usePrizes";
import PrizeNomineeCard from "./PrizeNomineeCard";
import PrizeWinnerControl from "./PrizeWinnerControl";
import Post from "../post/Post";

interface PrizeSectionProps {
  prize: ResolvedPrize;
  // Every post the caller has nominated for any prize (drives the prize icon fill).
  nominatedPostIds?: Set<string>;
  callerUserID?: string;
  callerPermissions?: string[];
  isOrganizer: boolean;
  onPostChanged: () => void;
  onWinnerAnnounced: () => void;
}

const PrizeSection: React.FC<PrizeSectionProps> = ({
  prize,
  nominatedPostIds,
  callerUserID,
  callerPermissions,
  isOrganizer,
  onPostChanged,
  onWinnerAnnounced,
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // The single full-size post for this prize: the announced winner by default,
  // replaced by whichever nominee the caller taps to enlarge.
  const winnerPostId =
    prize.nominees.find((n) => n.isWinner)?.post?.id ?? null;
  const defaultFullId = prize.announced ? winnerPostId : null;
  const fullId = expandedId ?? defaultFullId;
  const fullNominee =
    fullId != null
      ? prize.nominees.find((n) => n.post?.id === fullId) ?? null
      : null;

  const fullIdRef = useRef<string | null>(null);
  fullIdRef.current = fullId;
  const itemRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  // Bring the expanded post fully into view, but only if part of it is clipped
  // by the fixed header, the floating bottom nav, or the viewport edges - and
  // scroll the minimum distance needed to do it.
  const ensureFullyVisible = (id: string) => {
    const el = itemRefs.current.get(id);
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const headerEl = document.getElementById("event-header");
    const navEl = document.getElementById("event-bottom-nav");
    const topBound = headerEl ? headerEl.getBoundingClientRect().bottom : 0;
    const bottomBound = navEl ? navEl.getBoundingClientRect().top : window.innerHeight;
    const tallerThanViewport = rect.height > bottomBound - topBound;

    let delta = 0;
    if (rect.top < topBound || tallerThanViewport) {
      delta = rect.top - topBound;
    } else if (rect.bottom > bottomBound) {
      delta = rect.bottom - bottomBound;
    } else {
      return; // already fully visible
    }
    window.scrollBy({ top: delta, behavior: "smooth" });
  };

  const handleClick = (postId: string) => {
    // Tapping the current full post collapses back to the default (winner or none).
    const nextExpandedId = fullId === postId ? null : postId;
    setExpandedId(nextExpandedId);
    const nextFullId = nextExpandedId ?? defaultFullId;
    if (nextFullId) {
      // Fallback in case the layout animation's completion callback doesn't fire.
      setTimeout(() => {
        if (fullIdRef.current === nextFullId) ensureFullyVisible(nextFullId);
      }, 500);
    }
  };

  return (
    <section className=" overflow-hidden bg-white border-b border-gray-100">
      <div className="flex items-start justify-between gap-3 px-4 pt-4">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-gray-800">{prize.name}</h2>
          {prize.header && (
            <p className="-ml-2 inline-block rounded-full bg-sky-50 px-3 py-px text-xs font-medium text-sky-600">
              {prize.header}
            </p>
          )}
        </div>

        {isOrganizer && !prize.announced && callerUserID && (
          <PrizeWinnerControl
            prize={prize}
            callerUserID={callerUserID}
            onAnnounced={onWinnerAnnounced}
          />
        )}
      </div>
      {prize.description && (
        <p className="mx-4 mb-2 text-xs text-gray-500">{prize.description}</p>
      )}

      {prize.nominees.length === 0 ? (
        <p className="px-4 pb-4 text-xs text-gray-400">
          Time to submit your photos!
        </p>
      ) : (
        <>
          {fullNominee?.post && (
            <motion.div
              layout
              transition={{ type: "spring", duration: 0.45, ease: [0.4, 0, 0.2, 1] }}
              onLayoutAnimationComplete={() => {
                if (fullId && fullIdRef.current === fullId) ensureFullyVisible(fullId);
              }}
              ref={(el) => {
                if (!fullId) return;
                if (el) itemRefs.current.set(fullId, el);
              }}
              className="relative mt-3"
            >
              {fullNominee.isWinner && (
                <span className="absolute left-2 top-2 z-10 inline-flex items-center gap-0.5 rounded-full bg-amber-500 px-2 py-0.5 text-[11px] font-semibold text-white">
                  <Trophy size={12} /> Winner
                </span>
              )}
              <Post
                item={{
                  ...fullNominee.post,
                  nominatedByCaller: nominatedPostIds?.has(fullNominee.post.id),
                }}
                uploadedByUser={fullNominee.post.uploadedByUser}
                callerUserID={callerUserID}
                callerPermissions={callerPermissions}
                onVoteChanged={onPostChanged}
                onLikeToggled={onPostChanged}
                onCommentCountChanged={onPostChanged}
                onMediaClick={() => handleClick(fullNominee.post!.id)}
              />
            </motion.div>
          )}

          <div className="flex snap-x overflow-x-auto">
            {prize.nominees.map((nominee, i) => {
              const postId = nominee.post?.id;
              return (
                <div
                  key={postId ?? `winner-removed-${i}`}
                  className="w-1/3 shrink-0"
                >
                  <PrizeNomineeCard
                    nominee={nominee}
                    rank={i}
                    announced={prize.announced}
                    onClick={() => postId && handleClick(postId)}
                  />
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
};

export default PrizeSection;
