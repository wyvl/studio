export const USERS_URL = import.meta.env.VITE_USERS_URL || 'http://localhost:8080';

export interface UserSummary {
  id: string;
  name: string;
  avatarUrl: string | null;
}

export interface UserProfile extends UserSummary {
  relatedUsers: UserSummary[];
  permissions: string[];
}

export const searchUsers = async (callerUserID: string, idStartWith: string): Promise<UserSummary[]> => {
  const params = new URLSearchParams({ callerUserID });
  if (idStartWith) params.set('idStartWith', idStartWith);

  const res = await fetch(`${USERS_URL}?${params.toString()}`);
  if (!res.ok) {
    throw new Error('Failed to search users');
  }
  const data = await res.json();
  return data.users ?? [];
};

export const fetchUser = async (callerUserID: string, id: string): Promise<UserProfile | null> => {
  const params = new URLSearchParams({ callerUserID, id });
  const res = await fetch(`${USERS_URL}?${params.toString()}`);

  if (res.status === 404) {
    return null;
  }
  if (!res.ok) {
    throw new Error('Failed to fetch user');
  }
  const data = await res.json();
  return { ...data, permissions: data.permissions ?? [] };
};
