import { PhotoPostsContext, usePhotoPostsState } from "./usePhotoPosts";

// Follows CurrentUserProvider: a thin wrapper exposing usePhotoPostsState() via context
// so Feed and Gallery share one canonical set of posts.
export const PhotoPostsProvider: React.FC<{ callerUserID?: string; children: React.ReactNode }> = ({
  callerUserID,
  children,
}) => {
  const state = usePhotoPostsState(callerUserID);
  return <PhotoPostsContext.Provider value={state}>{children}</PhotoPostsContext.Provider>;
};
