export const PHOTO_LIKES_URL = import.meta.env.VITE_PHOTO_LIKES_URL || 'http://localhost:8080';

export interface PhotoLikeResult {
  photoPostId: string;
  likeCount: number;
  liked: boolean;
}

export const postPhotoLike = async (params: {
  photoPostId: string;
  userID: string;
}): Promise<PhotoLikeResult> => {
  const res = await fetch(PHOTO_LIKES_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params)
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to update like');
  }
  return res.json();
};
