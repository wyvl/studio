export const STORIES_URL = import.meta.env.VITE_STORIES_URL || 'http://localhost:8080';

export type StoryPerson = 'demo' | 'demo1' | 'ceremony' | 'vow' | 'iceCream' | 'reception';

export interface Story {
  id: string;
  person: StoryPerson;
  photoPostId: string | null;
  baseUrl: string | null;
  mimeType: string | null;
  createdAt: string | null;
}

export const fetchStories = async (): Promise<Story[]> => {
  const res = await fetch(STORIES_URL);
  if (!res.ok) {
    throw new Error('Failed to load stories');
  }
  const data = await res.json();
  return data.stories ?? [];
};

export const attachPhotoPostToStory = async (params: {
  callerUserID: string;
  photoPostId: string;
  person: StoryPerson;
}): Promise<Story> => {
  const res = await fetch(STORIES_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params)
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to add photo to story');
  }

  return res.json();
};

export const detachPhotoPostFromStory = async (params: {
  id: string;
  callerUserID: string;
}): Promise<void> => {
  const res = await fetch(STORIES_URL, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params)
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to remove photo from story');
  }
};
