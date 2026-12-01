import { useEffect } from "react";
import { verifyUserId } from "../utils/currentUser";
import type { UserProfile } from "../utils/users";

// Signs in as the user named by a `?user=<id>` link (if that user exists), then
// strips the param from the URL.
export default function useUserParamLogin(userId: string | null, login: (profile: UserProfile) => void) {
  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("user")?.trim();
    if (!param) return;

    const stripUserParam = () => {
      const url = new URL(window.location.href);
      url.searchParams.delete("user");
      window.history.replaceState({}, "", url);
    };

    // Already logged in as this user - nothing to verify.
    if (userId === param) {
      stripUserParam();
      return;
    }

    // Debounce: if this effect re-runs (or the component unmounts) before the
    // delay elapses, cancel the pending verify so only the last call fires.
    const timer = setTimeout(() => {
      verifyUserId(param)
        .then((profile) => {
          if (profile) {
            console.log(`Logging in as user ${profile.id} from the user param`);
            login(profile);
          } else {
            console.warn(`Invalid user id in the user param: ${param}`);
          }
        })
        .catch(() => {
          /* invalid user id - ignore and act as if not logged in */
        })
        .finally(stripUserParam);
    }, 500);

    return () => {
      clearTimeout(timer);
    };
  }, [login, userId]);
}
