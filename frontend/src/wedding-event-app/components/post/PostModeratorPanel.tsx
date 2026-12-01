import type { PostModeration } from "../../hooks/usePostModeration";
import type { Story, StoryPerson } from "../../utils/stories";
import { PERSON_OPTIONS, personLabel } from "../../utils/storyPersons";
import TagTypeahead from "../common/TagTypeahead";

interface PostModeratorPanelProps {
  moderation: PostModeration;
  attachedStories: Story[];
  canAddStories: boolean;
  canDelete: boolean;
}

// Shown under a post while a moderator edits it: tags, story membership, save / delete.
const PostModeratorPanel: React.FC<PostModeratorPanelProps> = ({ moderation: m, attachedStories, canAddStories, canDelete }) => (
  <div className="space-y-3 border-t border-gray-100 p-3">
    {m.loading ? (
      <div className="flex justify-center py-4">
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-gray-300 border-t-sky-400" />
      </div>
    ) : (
      <>
        <TagTypeahead
          prefix="@"
          suggestOnPrefix
          noun="person"
          placeholder="@ mention someone"
          selected={m.mentions}
          onChange={m.setMentions}
          search={m.searchMentions}
          onUnresolvedChange={m.setMentionsUnresolved}
          disabled={m.busy}
        />
        <TagTypeahead
          prefix="#"
          suggestOnPrefix
          noun="hashtag"
          placeholder="# add a hashtag"
          selected={m.hashTags}
          onChange={m.setHashTags}
          search={m.searchTags}
          onUnresolvedChange={m.setHashTagsUnresolved}
          disabled={m.busy}
        />

        {canAddStories && (
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-gray-500">Stories</p>
            <div className="flex flex-wrap gap-1.5">
              {attachedStories.map((s) => (
                <span
                  key={s.id}
                  className="inline-flex items-center gap-1 rounded-full bg-sky-50 border border-sky-200 text-sky-600 text-xs px-2 py-0.5"
                >
                  {personLabel(s.person)}
                  <button
                    type="button"
                    onClick={() => m.detachStory(s.id)}
                    disabled={m.busy}
                    aria-label={`Remove from ${personLabel(s.person)} story`}
                    className="text-sky-400 hover:text-sky-600"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <select
                value={m.storyPerson}
                onChange={(e) => m.setStoryPerson(e.target.value as StoryPerson | "")}
                disabled={m.busy}
                className={`rounded-lg border border-gray-200 px-2 py-1 text-xs flex-auto ${m.storyPerson ? "text-gray-900" : "text-gray-400"}`}
              >
                <option value="">Add to story…</option>
                {PERSON_OPTIONS.map((p) => (
                  <option key={p.value} value={p.value}>{p.label}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={m.attachStory}
                disabled={m.busy || !m.storyPerson}
                className="rounded-full bg-sky-400 text-white text-xs px-3 py-1 disabled:opacity-50"
              >
                Add
              </button>
            </div>
          </div>
        )}

        {m.error && <p className="text-xs text-red-500">{m.error}</p>}

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={m.cancel}
            disabled={m.busy}
            className="rounded-full border border-gray-200 text-gray-500 px-4 py-1.5 text-sm"
          >
            Cancel
          </button>
          {canDelete && (
            <button
              type="button"
              onClick={m.remove}
              disabled={m.busy}
              className="flex-auto rounded-full text-sm text-white bg-rose-400 py-1"
            >
              Delete
            </button>
          )}
          <button
            type="button"
            onClick={m.save}
            disabled={m.busy}
            className="flex-auto rounded-full bg-sky-400 text-white py-1.5 text-sm disabled:opacity-60"
          >
            {m.busy ? "Saving…" : "Save"}
          </button>
        </div>
      </>
    )}
  </div>
);

export default PostModeratorPanel;
