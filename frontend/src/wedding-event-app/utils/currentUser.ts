import { fetchUser, UserProfile } from "./users";

const USER_ID_STORAGE_KEY = "socialUserId";
const USER_STORAGE_KEY = "socialUser";

export const getUserId = (): string | null => {
  const stored = localStorage.getItem(USER_ID_STORAGE_KEY)?.trim();
  return stored || null;
};

export const setUserId = (userId: string): void => {
  localStorage.setItem(USER_ID_STORAGE_KEY, userId.trim());
};

export const clearUserId = (): void => {
  localStorage.removeItem(USER_ID_STORAGE_KEY);
};

export const getStoredUser = (): UserProfile | null => {
  const stored = localStorage.getItem(USER_STORAGE_KEY);
  if (!stored) return null;
  try {
    return JSON.parse(stored) as UserProfile;
  } catch {
    return null;
  }
};

export const setStoredUser = (user: UserProfile): void => {
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
};

export const clearStoredUser = (): void => {
  localStorage.removeItem(USER_STORAGE_KEY);
};

// Verifies a typed user id against GET /users (single mode), using the same id as its
// own callerUserID - the bootstrap case for someone who isn't signed in yet.
export const verifyUserId = async (userId: string): Promise<UserProfile | null> => {
  return fetchUser(userId, userId);
};
