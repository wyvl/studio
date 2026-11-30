import { useEffect, useState } from "react";
import { fetchUser, UserSummary } from "../utils/users";

// Sources "from" pill options (self + related users) from GET /users single mode for
// the signed-in userId - not from an invite code.
export default function useFromOptions(userId: string | null) {
  const [options, setOptions] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(Boolean(userId));

  useEffect(() => {
    if (!userId) {
      setOptions([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    fetchUser(userId, userId)
      .then((user) => {
        if (cancelled) return;
        if (!user) {
          setOptions([]);
          return;
        }
        setOptions([{ id: user.id, name: user.name, avatarUrl: user.avatarUrl }, ...user.relatedUsers]);
      })
      .catch((err) => {
        console.error(err);
        if (!cancelled) setOptions([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [userId]);

  return { options, loading };
}
