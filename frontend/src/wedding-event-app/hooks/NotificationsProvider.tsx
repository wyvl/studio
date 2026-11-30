import { NotificationsContext, useNotificationsState } from "./useNotifications";

// Follows PhotoPostsProvider: a thin wrapper exposing useNotificationsState() via
// context so the header badge and the notifications panel share one poll loop.
export const NotificationsProvider: React.FC<{
  callerUserID?: string;
  children: React.ReactNode;
}> = ({ callerUserID, children }) => {
  const state = useNotificationsState(callerUserID);
  return <NotificationsContext.Provider value={state}>{children}</NotificationsContext.Provider>;
};
