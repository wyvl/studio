import { useCallback, useEffect, useState } from "react";
import { fetchPrizes, PrizeWithNominees } from "../utils/prizes";
import { fetchMediaItemsByIds } from "../utils/photoTokenManager";
import { ResolvedPhotoPost } from "./usePhotoPosts";

export interface ResolvedPrizeNominee {
  voteCount: number;
  isWinner: boolean;
  post: ResolvedPhotoPost | null;
}

export interface ResolvedPrize extends Omit<PrizeWithNominees, "nominees"> {
  nominees: ResolvedPrizeNominee[];
}

// Page-local hook (like useGuestbook): loads every prize with its ranked nominees and
// resolves each nominee's Google Photos media URL client-side.
export default function usePrizes(callerUserID?: string) {
  const [prizes, setPrizes] = useState<ResolvedPrize[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { prizes: raw } = await fetchPrizes(callerUserID);

      const mediaItemIds = raw.flatMap((p) =>
        p.nominees.map((n) => n.post?.mediaItemId).filter((id): id is string => Boolean(id))
      );
      const mediaById = await fetchMediaItemsByIds(mediaItemIds);

      setPrizes(
        raw.map((p) => ({
          ...p,
          nominees: p.nominees.map((n) => ({
            voteCount: n.voteCount,
            isWinner: n.isWinner,
            post: n.post
              ? {
                  ...n.post,
                  baseUrl: mediaById.get(n.post.mediaItemId)?.baseUrl ?? null,
                  mediaType: mediaById.get(n.post.mediaItemId)?.mimeType ?? null,
                  videoStatus: mediaById.get(n.post.mediaItemId)?.videoStatus ?? null,
                }
              : null,
          })),
        }))
      );
    } catch (err: unknown) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Couldn't load prizes");
    } finally {
      setLoading(false);
    }
  }, [callerUserID]);

  useEffect(() => {
    void load();
  }, [load]);

  return { prizes, loading, error, refetch: load };
}
