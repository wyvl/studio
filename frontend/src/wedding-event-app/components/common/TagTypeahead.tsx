import { useEffect, useState } from "react";

export interface TagOption {
  id: string;
  label: string;
}

interface TagTypeaheadProps {
  placeholder: string;
  selected: TagOption[];
  onChange: (next: TagOption[]) => void;
  search: (query: string) => Promise<TagOption[]>;
  disabled?: boolean;
  // Optional trigger character (e.g. "@" for mentions, "#" for hashtags). When set,
  // a leading prefix the user types is stripped before calling `search`, so typing
  // "@demo" or "#ceremony" searches for "demo" / "ceremony".
  prefix?: string;
  // When set together with `prefix`, typing just the prefix (e.g. "#") calls
  // `search("")` and shows every option, so the full list is discoverable.
  suggestOnPrefix?: boolean;
  // Fired whenever the input holds text the user has typed but not yet resolved
  // to a chip (either still mid-selection, or no such user/hashtag exists). The
  // parent uses this to block posting until the field is cleared or a match picked.
  onUnresolvedChange?: (unresolved: boolean) => void;
  // Noun shown in the "no such X" error (e.g. "person", "hashtag"). Defaults to "match".
  noun?: string;
}

// Strip one or more leading prefix chars (and surrounding whitespace) from the query.
const stripPrefix = (value: string, prefix?: string) => {
  let next = value.trimStart();
  if (prefix) {
    while (next.startsWith(prefix)) next = next.slice(prefix.length).trimStart();
  }
  return next;
};

// Generic type-ahead tag picker, used for both @userID mentions and #hashtag search
// on ADD PHOTOS - shows selected chips (removable) and a debounced results dropdown.
const TagTypeahead: React.FC<TagTypeaheadProps> = ({
  placeholder,
  selected,
  onChange,
  search,
  disabled,
  prefix,
  suggestOnPrefix,
  onUnresolvedChange,
  noun = "match",
}) => {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<TagOption[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [blurred, setBlurred] = useState(false);

  const term = stripPrefix(query, prefix);
  // The user typed something that isn't a chip yet — including just the trigger
  // char ("@" / "#") with nobody picked.
  const hasUnresolvedText = query.trim().length > 0;
  // No option matches the text they typed — the person/hashtag doesn't exist.
  const noSuchOption =
    hasUnresolvedText && !!term.trim() && !loading && results.length === 0;

  useEffect(() => {
    onUnresolvedChange?.(hasUnresolvedText);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasUnresolvedText]);
  // The user has typed only the trigger char (e.g. "#") — show a short list of
  // available options rather than nothing.
  const showPrefixSuggestions =
    !!suggestOnPrefix && !!prefix && query.trimStart().startsWith(prefix) && !term.trim();

  useEffect(() => {
    if (!term.trim() && !showPrefixSuggestions) {
      setResults([]);
      return;
    }

    let cancelled = false;
    setLoading(true);

    const timer = setTimeout(() => {
      search(term)
        .then((found) => {
          if (cancelled) return;
          setResults(found.filter((f) => !selected.some((s) => s.id === f.id)));
        })
        .catch((err) => {
          console.error(err);
          if (!cancelled) setResults([]);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 500);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [term, showPrefixSuggestions]);

  const addOption = (option: TagOption) => {
    onChange([...selected, option]);
    setQuery("");
    setResults([]);
    setIsOpen(false);
    setBlurred(false);
  };

  const removeOption = (id: string) => {
    onChange(selected.filter((o) => o.id !== id));
  };

  return (
    <div className="relative">
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-1.5">
          {selected.map((option) => (
            <span
              key={option.id}
              className="inline-flex items-center gap-1 rounded-full bg-sky-50 border border-sky-200 text-sky-600 text-xs px-2 py-0.5"
            >
              {option.label}
              <button
                type="button"
                onClick={() => removeOption(option.id)}
                disabled={disabled}
                aria-label={`Remove ${option.label}`}
                className="text-sky-400 hover:text-sky-600"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
      <input
        type="text"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setIsOpen(true);
          setBlurred(false);
        }}
        onFocus={() => setIsOpen(true)}
        onBlur={() => {
          setBlurred(true);
          setTimeout(() => setIsOpen(false), 150);
        }}
        disabled={disabled}
        placeholder={placeholder}
        className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs focus:outline-none focus:border-sky-300 disabled:opacity-60"
      />
      {isOpen && (term.trim() || showPrefixSuggestions) && (
        <div className="absolute z-20 mt-1 w-full max-h-40 overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-md">
          {loading && <p className="px-2.5 py-1.5 text-xs text-gray-400">Searching...</p>}
          {!loading && results.length === 0 && (
            <p className="px-2.5 py-1.5 text-xs text-gray-400">No matches.</p>
          )}
          {!loading &&
            results.map((option) => (
              <button
                key={option.id}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => addOption(option)}
                className="block w-full text-left px-2.5 py-1.5 text-xs text-gray-700 hover:bg-sky-50"
              >
                {option.label}
              </button>
            ))}
        </div>
      )}
      {hasUnresolvedText && (blurred || noSuchOption) && (
        <p className="mt-1 text-xs text-red-500">
          {noSuchOption
            ? `No ${noun} for "${term.trim()}".`
            : `Tap a suggestion to add it, or clear this field.`}
        </p>
      )}
    </div>
  );
};

export default TagTypeahead;
