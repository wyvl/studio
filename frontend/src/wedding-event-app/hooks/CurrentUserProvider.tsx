import { CurrentUserContext, useCurrentUserState } from "./useCurrentUser";

export const CurrentUserProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const state = useCurrentUserState();
  return <CurrentUserContext.Provider value={state}>{children}</CurrentUserContext.Provider>;
};
