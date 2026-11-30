import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  getUserId,
  setUserId as persistUserId,
  clearUserId,
  getStoredUser,
  setStoredUser,
  clearStoredUser,
} from "../utils/currentUser";
import { fetchUser, UserProfile } from "../utils/users";

export interface CurrentUserState {
  userId: string | null;
  user: UserProfile | null;
  loading: boolean;
  hasPermission: (flag: string) => boolean;
  login: (profile: UserProfile) => void;
  logout: () => void;
  refetch: () => void;
}

// All consumers must share a single instance of this state (via CurrentUserProvider,
// in ./CurrentUserProvider) so that signing in in one component (e.g. ProfilePage) is
// immediately reflected in every other component reading auth state (e.g. the like
// button, comments).
export function useCurrentUserState(): CurrentUserState {
  const [userId, setUserIdState] = useState<string | null>(() => getUserId());
  const [user, setUser] = useState<UserProfile | null>(() => {
    if (!userId) return null;
    const stored = getStoredUser();
    if (!stored || stored.id !== userId) return null;
    return { ...stored, permissions: stored.permissions ?? [] };
  });
  const [loading, setLoading] = useState(Boolean(userId));

  const loadUser = useCallback(() => {
    if (!userId) {
      setUser(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    fetchUser(userId, userId)
      .then((result) => {
        if (result) {
          setStoredUser(result);
        } else {
          clearStoredUser();
        }
        setUser(result);
      })
      .catch((err) => {
        console.error(err);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, [userId]);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const login = (profile: UserProfile) => {
    persistUserId(profile.id);
    setStoredUser(profile);
    setUser(profile);
    setUserIdState(profile.id);
  };

  const logout = () => {
    clearUserId();
    clearStoredUser();
    setUser(null);
    setUserIdState(null);
  };

  const hasPermission = (flag: string) => (user?.permissions ?? []).includes(flag);

  return { userId, user, loading, hasPermission, login, logout, refetch: loadUser };
}

export const CurrentUserContext = createContext<CurrentUserState | null>(null);

export default function useCurrentUser(): CurrentUserState {
  const context = useContext(CurrentUserContext);
  if (!context) {
    throw new Error("useCurrentUser must be used within a CurrentUserProvider");
  }
  return context;
}
