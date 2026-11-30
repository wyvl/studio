import { StoriesContext, useStoriesState } from "./useStories";

export const StoriesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const state = useStoriesState();
  return <StoriesContext.Provider value={state}>{children}</StoriesContext.Provider>;
};
