const INVITE_QUERY_PARAM = "invite";
const INVITE_STORAGE_KEY = "inviteCode";

export const setInviteCode = (inviteCode: string): void => {
  localStorage.setItem(INVITE_STORAGE_KEY, inviteCode.trim());
};

export const getInviteCode = (): string | null => {
  const queryValue = new URLSearchParams(window.location.search).get(INVITE_QUERY_PARAM)?.trim();

  if (queryValue) {
    setInviteCode(queryValue);
    return queryValue;
  }

  const storedValue = localStorage.getItem(INVITE_STORAGE_KEY)?.trim();
  return storedValue || null;
};

// Clears the stored invite code and strips it from the URL without navigating away.
export const clearInviteCodeSilently = (): void => {
  localStorage.removeItem(INVITE_STORAGE_KEY);

  const url = new URL(window.location.href);
  url.searchParams.delete(INVITE_QUERY_PARAM);
  window.history.replaceState({}, "", url.toString());
};

export const clearInviteCode = (): void => {
  clearInviteCodeSilently();
  window.location.reload();
};
