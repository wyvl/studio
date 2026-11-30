import { PhotoPost } from "./photoPosts";

export const PHOTO_VOTES_URL = import.meta.env.VITE_PHOTO_VOTES_URL || 'http://localhost:8080';

export interface PrizeNominee {
  voteCount: number;
  isWinner: boolean;
  post: PhotoPost | null;
}

export interface PrizeWithNominees {
  id: string;
  name: string;
  header: string | null;
  description: string | null;
  order: number;
  callerVotedPhotoPostIds: string[];
  announced: boolean;
  winnerPostId: string | null;
  announcedAt: string | null;
  nominees: PrizeNominee[];
}

export const fetchPrizes = async (
  callerUserID?: string
): Promise<{ prizes: PrizeWithNominees[] }> => {
  const query = new URLSearchParams();
  if (callerUserID) query.set('callerUserID', callerUserID);
  const qs = query.toString();

  const res = await fetch(`${PHOTO_VOTES_URL}${qs ? `?${qs}` : ''}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to load prizes');
  }
  return res.json();
};

export const castPrizeVote = async (params: {
  callerUserID: string;
  prizeId: string;
  photoPostId: string;
}): Promise<{ prizeId: string; photoPostId: string; voted: boolean; voteCount: number }> => {
  const res = await fetch(PHOTO_VOTES_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params)
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const error = new Error(err.error || 'Failed to save your vote') as Error & { code?: string };
    if (res.status === 409) error.code = 'PRIZE_ANNOUNCED';
    throw error;
  }
  return res.json();
};

export const announcePrizeWinner = async (params: {
  callerUserID: string;
  prizeId: string;
  photoPostId: string;
}): Promise<{
  prizeId: string;
  winnerPostId: string;
  announced: true;
  announcedAt: string;
  winnerVoteCount: number;
}> => {
  const res = await fetch(PHOTO_VOTES_URL, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params)
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const error = new Error(err.error || 'Failed to announce winner') as Error & { code?: string };
    if (res.status === 422) error.code = 'NOT_ELIGIBLE';
    if (res.status === 409) error.code = 'ALREADY_ANNOUNCED';
    throw error;
  }
  return res.json();
};
