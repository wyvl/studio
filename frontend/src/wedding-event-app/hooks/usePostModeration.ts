import { useState } from "react";
import type { TagOption } from "../components/common/TagTypeahead";
import { fetchHashTagsByKeys, searchHashTags } from "../utils/hashTags";
import { deletePhotoPost, PhotoPost, updatePhotoPost } from "../utils/photoPosts";
import type { StoryPerson } from "../utils/stories";
import { fetchUser, searchUsers } from "../utils/users";

interface ModeratedPost {
  id: string;
  mentionedUserIDs?: string[];
  hashTags?: string[];
}

interface Options {
  callerUserID?: string;
  onEdited?: (post: PhotoPost) => void;
  onDeleted?: (photoPostId: string) => void;
  onModeratorEditingChange?: (editing: boolean) => void;
  onAttachStory?: (person: StoryPerson) => Promise<void>;
  onDetachStory?: (storyId: string) => Promise<void>;
}

// A moderator's in-place edit of a posted photo: re-tag @mentions / #hashtags,
// attach it to a story, or delete it.
export default function usePostModeration(
  item: ModeratedPost,
  { callerUserID, onEdited, onDeleted, onModeratorEditingChange, onAttachStory, onDetachStory }: Options
) {
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mentions, setMentions] = useState<TagOption[]>([]);
  const [hashTags, setHashTags] = useState<TagOption[]>([]);
  // True while a mention / hashtag field holds text not yet resolved to a chip.
  const [mentionsUnresolved, setMentionsUnresolved] = useState(false);
  const [hashTagsUnresolved, setHashTagsUnresolved] = useState(false);
  const [storyPerson, setStoryPerson] = useState<StoryPerson | "">("");

  const enter = async () => {
    if (!callerUserID) return;
    setIsEditing(true);
    onModeratorEditingChange?.(true);
    setError(null);
    setLoading(true);
    try {
      const mentionIDs = item.mentionedUserIDs ?? [];
      const hashKeys = item.hashTags ?? [];
      const [users, tags] = await Promise.all([
        Promise.all(mentionIDs.map((id) => fetchUser(callerUserID, id))),
        fetchHashTagsByKeys(callerUserID, hashKeys),
      ]);
      setMentions(mentionIDs.map((id, i) => ({ id, label: users[i]?.name ?? id })));
      setHashTags(
        hashKeys.map((key) => ({
          id: key,
          label: tags.find((h) => h.id === key)?.name ?? key,
        }))
      );
    } catch (err) {
      console.error(err);
      setError("Couldn't load the post's tags.");
    } finally {
      setLoading(false);
    }
  };

  const cancel = () => {
    setIsEditing(false);
    onModeratorEditingChange?.(false);
    setError(null);
    setMentionsUnresolved(false);
    setHashTagsUnresolved(false);
  };

  const searchMentions = async (query: string): Promise<TagOption[]> => {
    if (!callerUserID) return [];
    const users = await searchUsers(callerUserID, query);
    return users.map((u) => ({ id: u.id, label: u.name }));
  };

  const searchTags = async (query: string): Promise<TagOption[]> => {
    if (!callerUserID) return [];
    const tags = await searchHashTags(callerUserID, query);
    return tags.map((t) => ({ id: t.id, label: t.name }));
  };

  const save = async () => {
    if (!callerUserID) return;
    if (mentionsUnresolved || hashTagsUnresolved) {
      setError("Finish selecting or clear the @mention / #hashtag field before saving.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const updated = await updatePhotoPost({
        id: item.id,
        callerUserID,
        mentionedUserIDs: mentions.map((m) => m.id),
        hashTags: hashTags.map((h) => h.id),
      });
      onEdited?.(updated);
      setIsEditing(false);
      onModeratorEditingChange?.(false);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Failed to save.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!callerUserID) return;
    if (!window.confirm("Delete this post? This can't be undone.")) return;
    setBusy(true);
    setError(null);
    try {
      await deletePhotoPost({ id: item.id, callerUserID });
      onModeratorEditingChange?.(false);
      onDeleted?.(item.id);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Failed to delete.");
      setBusy(false);
    }
  };

  // Runs a story change with the shared busy / error state.
  const runStoryAction = async (action: () => Promise<void>, failure: string) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : failure);
    } finally {
      setBusy(false);
    }
  };

  const attachStory = async () => {
    if (!storyPerson || !onAttachStory) return;
    await runStoryAction(async () => {
      await onAttachStory(storyPerson);
      setStoryPerson("");
    }, "Failed to add to story.");
  };

  const detachStory = async (storyId: string) => {
    if (!onDetachStory) return;
    await runStoryAction(() => onDetachStory(storyId), "Failed to remove from story.");
  };

  return {
    isEditing, loading, busy, error,
    mentions, setMentions, hashTags, setHashTags,
    setMentionsUnresolved, setHashTagsUnresolved,
    storyPerson, setStoryPerson,
    enter, cancel, save, remove, searchMentions, searchTags, attachStory, detachStory,
  };
}

export type PostModeration = ReturnType<typeof usePostModeration>;
