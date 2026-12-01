import { useEffect, useMemo, useRef, useState } from "react";
import { searchUsers } from "../../utils/users";
import { searchHashTags } from "../../utils/hashTags";
import useCurrentUser from "../../hooks/useCurrentUser";

export interface GalleryFilter {
  type: "mention" | "hashtag";
  // mention -> userID, hashtag -> lowercase hashtag key
  id: string;
  label: string;
}

const filterKey = (f: GalleryFilter) => `${f.type}:${f.id}`;

interface GalleryFilterBarProps {
  // hashtag keys present across the gallery's photos, used to seed the pill list
  galleryHashTags: string[];
  // every predefined wedding hashtag, in chronological order, preloaded by the
  // gallery so the pills are ready before the search bar is opened
  allHashTags: GalleryFilter[];
  selected: GalleryFilter[];
  onChange: (next: GalleryFilter[]) => void;
}

// Filter the gallery by @mentioned users and #hashtags. Type into the input to
// search for more (prefix with @ or # to narrow the kind); the pills below are a
// multi-select of your related users plus every hashtag used in the gallery.
const GalleryFilterBar: React.FC<GalleryFilterBarProps> = ({
  galleryHashTags,
  allHashTags,
  selected,
  onChange,
}) => {
  const { userId, user } = useCurrentUser();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GalleryFilter[]>([]);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  // pills discovered through search stick around so they can be toggled again
  const [extraPills, setExtraPills] = useState<GalleryFilter[]>([]);

  const selectedKeys = useMemo(
    () => new Set(selected.map(filterKey)),
    [selected]
  );

  const basePills = useMemo<GalleryFilter[]>(() => {
    const pills: GalleryFilter[] = [];
    const seen = new Set<string>();
    const push = (f: GalleryFilter) => {
      const k = filterKey(f);
      if (seen.has(k)) return;
      seen.add(k);
      pills.push(f);
    };

    if (user) push({ type: "mention", id: user.id, label: user.name });
    for (const related of user?.relatedUsers ?? []) {
      push({ type: "mention", id: related.id, label: related.name });
    }
    // Every predefined hashtag, in chronological order, after the user pills...
    for (const tag of allHashTags) push(tag);
    // ...then any hashtag used by a gallery photo that isn't in that set.
    for (const key of [...galleryHashTags].sort()) {
      push({ type: "hashtag", id: key, label: `#${key}` });
    }
    return pills;
  }, [user, allHashTags, galleryHashTags]);

  const pills = useMemo<GalleryFilter[]>(() => {
    const seen = new Set(basePills.map(filterKey));
    const all = [...basePills, ...extraPills.filter((p) => !seen.has(filterKey(p)))];
    // Selected pills float to the front (keeping their relative order) so the
    // active filters are always visible without scrolling.
    return [
      ...all.filter((p) => selectedKeys.has(filterKey(p))),
      ...all.filter((p) => !selectedKeys.has(filterKey(p))),
    ];
  }, [basePills, extraPills, selectedKeys]);

  const trimmed = query.trim();

  useEffect(() => {
    const raw = trimmed;
    if (!raw || !userId) {
      setResults([]);
      return;
    }

    const kind = raw[0] === "@" ? "mention" : raw[0] === "#" ? "hashtag" : "both";
    const term = kind === "both" ? raw : raw.slice(1);

    let cancelled = false;
    setLoading(true);
    const timer = setTimeout(() => {
      const tasks: Promise<GalleryFilter[]>[] = [];
      if (kind === "mention" || kind === "both") {
        tasks.push(
          searchUsers(userId, term).then((users) =>
            users.map((u) => ({ type: "mention" as const, id: u.id, label: u.name }))
          )
        );
      }
      if (kind === "hashtag" || kind === "both") {
        tasks.push(
          searchHashTags(userId, term).then((tags) =>
            tags.map((t) => ({ type: "hashtag" as const, id: t.id, label: `#${t.name}` }))
          )
        );
      }

      Promise.all(tasks)
        .then((lists) => {
          if (cancelled) return;
          const merged = lists.flat();
          const seen = new Set<string>();
          setResults(merged.filter((f) => (seen.has(filterKey(f)) ? false : seen.add(filterKey(f)))));
        })
        .catch((err) => {
          console.error(err);
          if (!cancelled) setResults([]);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [trimmed, userId]);

  const inputRef = useRef<HTMLInputElement>(null);

  const toggle = (f: GalleryFilter) => {
    const k = filterKey(f);
    if (selectedKeys.has(k)) {
      onChange(selected.filter((s) => filterKey(s) !== k));
    } else {
      onChange([...selected, f]);
    }
  };

  const pickResult = (f: GalleryFilter) => {
    setExtraPills((prev) =>
      prev.some((p) => filterKey(p) === filterKey(f)) ? prev : [...prev, f]
    );
    if (!selectedKeys.has(filterKey(f))) onChange([...selected, f]);
    setQuery("");
    setResults([]);
    setIsOpen(false);
    inputRef.current?.focus();
  };

  return (
    <div className="px-3 pt-3 pb-2">
      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onBlur={() => setTimeout(() => setIsOpen(false), 150)}
          placeholder={userId ? "Filter by @someone or #hashtag" : "Sign in to search people"}
          disabled={!userId}
          className="w-full rounded-full border border-gray-200 px-4 py-2 text-sm focus:outline-none focus:border-sky-300 disabled:bg-gray-50 disabled:text-gray-400"
        />
        {isOpen && trimmed && userId && (
          <div className="absolute z-20 mt-1 w-full max-h-52 overflow-y-auto rounded-xl border border-gray-200 bg-white shadow-lg">
            {loading && <p className="px-3 py-2 text-xs text-gray-400">Searching…</p>}
            {!loading && results.length === 0 && (
              <p className="px-3 py-2 text-xs text-gray-400">No matches.</p>
            )}
            {!loading &&
              results.map((f) => (
                <button
                  key={filterKey(f)}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pickResult(f)}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-gray-700 hover:bg-sky-50"
                >
                  <span className="text-sky-400">{f.type === "mention" ? "@" : "#"}</span>
                  {f.type === "mention" ? f.label : f.label.slice(1)}
                  {selectedKeys.has(filterKey(f)) && (
                    <span className="ml-auto text-xs text-sky-500">selected</span>
                  )}
                </button>
              ))}
          </div>
        )}
      </div>

      {pills.length > 0 && (
        <div className="-mx-3 mt-2 flex items-center gap-1.5 overflow-x-auto px-3 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {pills.map((f) => {
            const active = selectedKeys.has(filterKey(f));
            return (
              <button
                key={filterKey(f)}
                type="button"
                onClick={() => toggle(f)}
                className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition-colors ${
                  active
                    ? "border-sky-400 bg-sky-400 text-white"
                    : "border-gray-200 bg-white text-gray-600 hover:border-sky-300"
                }`}
              >
                <span className={active ? "text-white/80" : "text-sky-400"}>
                  {f.type === "mention" ? "@" : "#"}
                </span>
                {f.type === "mention" ? f.label : f.label.slice(1)}
              </button>
            );
          })}
          {selected.length > 0 && (
            <button
              type="button"
              onClick={() => onChange([])}
              className="inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs text-gray-400 underline hover:text-gray-600"
            >
              Clear
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default GalleryFilterBar;
