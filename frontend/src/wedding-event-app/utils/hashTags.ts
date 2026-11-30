export const HASH_TAGS_URL = import.meta.env.VITE_HASH_TAGS_URL || 'http://localhost:8080';

export interface HashTag {
  id: string;
  name: string;
  order?: number | null;
}

// The full, predefined set of wedding hashtags in chronological order (see the
// `order` field seeded by the former backend's addHashTagOrder script). Used to seed the
// gallery filter pills so every hashtag is offered, not just the ones already
// used by a photo.
export const fetchAllHashTags = async (callerUserID: string): Promise<HashTag[]> => {
  const params = new URLSearchParams({ callerUserID });

  const res = await fetch(`${HASH_TAGS_URL}?${params.toString()}`);
  if (!res.ok) {
    throw new Error('Failed to load hashtags');
  }
  const data = await res.json();
  return data.hashTags ?? [];
};

export const searchHashTags = async (callerUserID: string, startWith: string): Promise<HashTag[]> => {
  const params = new URLSearchParams({ callerUserID });
  if (startWith) params.set('startWith', startWith);

  const res = await fetch(`${HASH_TAGS_URL}?${params.toString()}`);
  if (!res.ok) {
    throw new Error('Failed to search hashtags');
  }
  const data = await res.json();
  return data.hashTags ?? [];
};

// Exact-key batch lookup: resolve a post's stored lowercase hashtag keys to display
// names in one request (post-edit typeahead, use case 6).
export const fetchHashTagsByKeys = async (callerUserID: string, keys: string[]): Promise<HashTag[]> => {
  if (keys.length === 0) return [];
  const params = new URLSearchParams({ callerUserID, keys: keys.join(',') });

  const res = await fetch(`${HASH_TAGS_URL}?${params.toString()}`);
  if (!res.ok) {
    throw new Error('Failed to resolve hashtags');
  }
  const data = await res.json();
  return data.hashTags ?? [];
};
