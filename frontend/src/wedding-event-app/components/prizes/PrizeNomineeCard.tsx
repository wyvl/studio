import { SquareCheck, Trophy } from "lucide-react";
import { ResolvedPrizeNominee } from "../../hooks/usePrizes";
import CachedImage from "../common/CachedImage";

interface PrizeNomineeCardProps {
  nominee: ResolvedPrizeNominee;
  rank: number;
  announced: boolean;
  onClick: () => void;
}

const PrizeNomineeCard: React.FC<PrizeNomineeCardProps> = ({
  nominee,
  announced,
  onClick,
}) => {
  const { post, voteCount, isWinner } = nominee;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative aspect-square w-full shrink-0 snap-start overflow-hidden`}
    >
      <div className={`h-full w-full ${announced && !isWinner ? "opacity-60" : ""}`}>
        {post === null ? (
          <div className="flex h-full w-full items-center justify-center px-2 text-center text-[11px] text-gray-400">
            Photo removed
          </div>
        ) : post.baseUrl ? (
          <CachedImage
            // Served from the media-cache service worker (Cache Storage on a hit,
            // no request to Google), keyed by mediaItemId like the feed/gallery.
            mediaItemId={post.mediaItemId}
            baseUrl={post.baseUrl}
            suffix="=w400"
            alt=""
            loading="lazy"
            wrapperClassName="h-full w-full"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center px-2 text-center text-[11px] text-gray-400">
            Photo unavailable
          </div>
        )}
      </div>

      <span className="absolute bottom-1 right-1 inline-flex items-center gap-1 rounded-full bg-black/55 px-1.5 py-0.5 text-[11px] font-semibold text-white">
        <SquareCheck size={12} />
        {voteCount}
      </span>

      {isWinner && (
        <span className="absolute left-1 top-1 inline-flex items-center gap-0.5 rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-semibold text-white">
          <Trophy size={11} /> Winner
        </span>
      )}
    </button>
  );
};

export default PrizeNomineeCard;
