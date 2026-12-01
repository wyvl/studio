import { useEffect, useRef, useState } from "react";
import { Download, Pencil, X } from "lucide-react";
import { GuestbookMessage, deleteGuestbookMessage, updateGuestbookMessage } from "../../utils/guestbook";
import { uploadPhotoBytes } from "../../utils/photoTokenManager";
import { FEED_STILL } from "../../utils/mediaCache";
import useFromOptions from "../../hooks/useFromOptions";
import CachedImage from "../common/CachedImage";
import FromUserPillSelect from "./FromUserPillSelect";
import ExpandableTextArea from "../common/ExpandableTextArea";
import { checkDemoUpload } from "../../../shared/wedding/demo/uploadRules";

interface GuestbookCardProps {
  message: GuestbookMessage;
  isOwnMessage: boolean;
  showDelete: boolean;
  currentUserId: string | null;
  onUpdated: () => void;
  onDownload?: (url: string, filename: string) => void;
}

const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "guest";

const GuestbookCard: React.FC<GuestbookCardProps> = ({
  message,
  isOwnMessage,
  showDelete,
  currentUserId,
  onUpdated,
  onDownload,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [text, setText] = useState(message.text);
  const [fromUserIDs, setFromUserIDs] = useState<string[]>(message.fromUsers.map((u) => u.id));
  const { options: fromOptions, loading: fromOptionsLoading } = useFromOptions(isEditing ? currentUserId : null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (isEditing) {
      textareaRef.current?.focus();
    }
  }, [isEditing]);

  const startEditing = () => {
    setText(message.text);
    setFromUserIDs(message.fromUsers.map((u) => u.id));
    setFile(null);
    setPreview(null);
    setError(null);
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setIsEditing(false);
    setError(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] ?? null;
    if (selected) {
      const rejection = checkDemoUpload(selected);
      if (rejection) {
        setError(rejection);
        e.target.value = "";
        return;
      }
    }
    setFile(selected);
    setPreview(selected ? URL.createObjectURL(selected) : null);
  };

  const handleSave = async () => {
    if (!currentUserId) {
      return;
    }
    if (!text.trim()) {
      setError("Message can't be empty.");
      return;
    }
    if (fromUserIDs.length === 0) {
      setError("Please choose who this message is from.");
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      const uploadToken = file ? await uploadPhotoBytes(file) : undefined;
      await updateGuestbookMessage({
        id: message.id,
        callerUserID: currentUserId,
        text: text.trim(),
        fromUserIDs,
        uploadToken
      });
      setIsEditing(false);
      onUpdated();
    } catch (err: unknown) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Failed to save changes.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!currentUserId) {
      return;
    }
    if (!window.confirm("Are you sure you want to delete this message? This can't be undone.")) {
      return;
    }

    setIsDeleting(true);
    setError(null);

    try {
      await deleteGuestbookMessage({ id: message.id, callerUserID: currentUserId });
      onUpdated();
    } catch (err: unknown) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Failed to delete message.");
      setIsDeleting(false);
    }
  };

  return (
    <div className="relative mx-auto w-[340px] flex flex-col items-center bg-white rounded-[6px] pt-3 pb-7 rounded-[2px] shadow-[0_6px_16px_rgba(0,0,0,0.15)]">
      {showDelete && !isEditing && (
        <div className="absolute top-2 right-2 z-10 flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={handleDelete}
            disabled={isDeleting}
            aria-label="Delete message"
            className="flex items-center justify-center w-7 h-7 rounded-full bg-white/90 text-gray-600 shadow hover:text-red-600 disabled:opacity-60"
          >
            <X size={14} />
          </button>
          {isOwnMessage && (
            <button
              type="button"
              onClick={startEditing}
              disabled={isDeleting}
              aria-label="Edit message"
              className="flex items-center justify-center w-7 h-7 rounded-full bg-white/90 text-gray-600 shadow hover:text-gray-900 disabled:opacity-60"
            >
              <Pencil size={14} />
            </button>
          )}
        </div>
      )}

      {message.downloadUrl && !isEditing && (
        <button
          type="button"
          onClick={() =>
            onDownload?.(message.downloadUrl as string, `guestbook-${slugify(message.from)}-${message.id}.jpg`)
          }
          aria-label="Download photo"
          className="absolute top-2 left-2 z-10 flex items-center justify-center w-7 h-7 rounded-full bg-white/90 text-gray-600 shadow hover:text-gray-900"
        >
          <Download size={14} />
        </button>
      )}

      <div className="aspect-square mt-6 w-[310px] h-[420px] overflow-hidden bg-gray-100 border border-gray-300 relative inset-shadow-grey-500 inset-shadow-sm">
        {preview || message.baseUrl ? (
          <CachedImage
            // A photo swapped via edit gets a new mediaItemId, so the cache key
            // changes with the bytes - no stale-cache handling needed.
            src={preview ?? undefined}
            mediaItemId={message.mediaItemId}
            baseUrl={message.baseUrl}
            suffix={FEED_STILL}
            alt="Guestbook check-in"
            loading="lazy"
            draggable={false}
            wrapperClassName="w-full h-full"
            className="w-full h-full select-none [-webkit-user-drag:none]"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-300 text-xs">
            Photo unavailable
          </div>
        )}

        {isEditing && (
          <>
            <input
              type="file"
              accept="image/*,.heic,.heif"
              onChange={handleFileChange}
              ref={fileInputRef}
              disabled={isSaving}
              className="hidden"
              id={`guestbook-edit-photo-${message.id}`}
            />
            <label
              htmlFor={`guestbook-edit-photo-${message.id}`}
              aria-label="Change photo"
              className="absolute inset-0 flex items-center justify-center bg-black/20 hover:bg-black/40 cursor-pointer transition-colors"
            >
              <span className="px-4 py-2 rounded-full bg-black/50 text-white text-sm font-medium shadow">
                Change photo
              </span>
            </label>
          </>
        )}
      </div>

      {isEditing ? (
        <div className="mt-3 space-y-2 w-full px-4">
          <ExpandableTextArea
            ref={textareaRef}
            value={text}
            onChange={(v) => setText(v)}
            placeholder="Leave a message on our Guestbook..."
            disabled={isSaving}
          />
          <div>
            <p className="text-xs font-medium text-gray-500 mb-1.5">From</p>
            <FromUserPillSelect
              options={fromOptions}
              value={fromUserIDs}
              onChange={setFromUserIDs}
              disabled={isSaving}
              loading={fromOptionsLoading}
            />
          </div>
          {error && <p className="text-xs text-red-500 text-center">{error}</p>}
          <div className="flex justify-center gap-3 mt-4">
            <button
              type="button"
              onClick={cancelEditing}
              disabled={isSaving}
              aria-label="Cancel"
              className="px-4 py-2 rounded-full border border-gray-200 text-gray-500"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              aria-label="Save"
              className="px-4 py-2 flex-auto rounded-full bg-sky-400 text-white disabled:opacity-60"
            >
              Save
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-3 px-1 text-center">
          <p className="text-base text-blue-800 text-balance leading-snug py-4">
            {message.text}
          </p>
          <p className="sacramento-regular text-base text-sky-400">{message.from}</p>
          {error && <p className="text-xs text-red-500 text-center mt-1">{error}</p>}
        </div>
      )}
    </div>
  );
};

export default GuestbookCard;
