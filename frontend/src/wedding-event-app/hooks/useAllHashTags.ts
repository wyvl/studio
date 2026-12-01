import { useEffect, useState } from "react";
import { fetchAllHashTags } from "../utils/hashTags";
import { GalleryFilter } from "../components/gallery/GalleryFilterBar";

interface AllHashTags {
  hashTags: GalleryFilter[];
  // true once the predefined-hashtag fetch has settled (or there's no user to
  // fetch for) - i.e. the filter bar has finished preloading.
  ready: boolean;
}

// Loads the full predefined set of wedding hashtags (in chronological `order`) as
// GalleryFilter pills, once per userID. Kept as a standalone hook so the gallery
// can start the fetch the moment its tab opens - before photos/images finish
// loading and before the search bar is ever mounted.
export default function useAllHashTags(userId: string | null | undefined): AllHashTags {
  const [hashTags, setHashTags] = useState<GalleryFilter[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!userId) {
      setReady(true);
      return;
    }
    let cancelled = false;
    setReady(false);
    fetchAllHashTags(userId)
      .then((list) => {
        if (cancelled) return;
        setHashTags(
          list.map((t) => ({ type: "hashtag" as const, id: t.id, label: `#${t.name}` }))
        );
      })
      .catch((err) => console.error(err))
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  return { hashTags, ready };
}
