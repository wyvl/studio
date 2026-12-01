import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { uploadPhotoBytes } from "../../utils/photoTokenManager";
import { postGuestbookMessage } from "../../utils/guestbook";
import { normalizeToDecodableImage, looksLikeHeic } from "../../utils/heicToJpeg";
import useFromOptions from "../../hooks/useFromOptions";
import FromUserPillSelect from "./FromUserPillSelect";
import { Crop, Image, ImagePlus } from "lucide-react";
import ExpandableTextArea from "../common/ExpandableTextArea";
import GuestbookPhotoCropper, { type CropState } from "./GuestbookPhotoCropper";
import { DEMO_LOCAL_UPLOAD_NOTE } from "../../../shared/wedding/demo/config";
import { checkDemoUpload } from "../../../shared/wedding/demo/uploadRules";

interface GuestbookFormProps {
  userId: string;
  onPosted: () => void;
}

const CONVERSION_FAILURE_MESSAGE =
  "We couldn't read this photo. Please choose a different one — or set your iPhone camera to Settings → Camera → Formats → Most Compatible and take it again.";

const GuestbookForm: React.FC<GuestbookFormProps> = ({ userId, onPosted }) => {
  const [text, setText] = useState("");
  const [fromUserIDs, setFromUserIDs] = useState<string[]>([]);
  const { options: fromOptions, loading: fromOptionsLoading } = useFromOptions(userId);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Crop flow state (create only). `sourceImageSrc` is the object URL of the
  // post-HEIC-conversion source — re-crops run against it, not the cropped output,
  // so repeated edits don't compound JPEG loss.
  const [sourceImageSrc, setSourceImageSrc] = useState<string | null>(null);
  const [cropperOpen, setCropperOpen] = useState(false);
  const [cropState, setCropState] = useState<CropState | undefined>(undefined);
  const [converting, setConverting] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [photoMenuOpen, setPhotoMenuOpen] = useState(false);

  // Track object URLs so we can revoke them on unmount / replacement (the original
  // create flow leaked these).
  const sourceUrlRef = useRef<string | null>(null);
  const previewUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current);
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  const setSource = (url: string | null) => {
    if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current);
    sourceUrlRef.current = url;
    setSourceImageSrc(url);
  };

  const setPreviewUrl = (url: string | null) => {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = url;
    setPreview(url);
  };

  const resetFileInput = () => {
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] ?? null;
    if (!selected) return;

    setFileError(null);

    const rejection = checkDemoUpload(selected);
    if (rejection) {
      setFileError(rejection);
      resetFileInput();
      return;
    }

    let decodable: File;
    if (looksLikeHeic(selected)) {
      setConverting(true);
      try {
        decodable = await normalizeToDecodableImage(selected);
      } catch (err) {
        console.error(err);
        setConverting(false);
        setFileError(CONVERSION_FAILURE_MESSAGE);
        resetFileInput();
        return;
      }
      setConverting(false);
    } else {
      decodable = selected;
    }

    setSource(URL.createObjectURL(decodable));
    setCropState(undefined);
    setCropperOpen(true);
  };

  const handleCropComplete = ({ file: cropped, crop, zoom }: { file: File } & CropState) => {
    setFile(cropped);
    setPreviewUrl(URL.createObjectURL(cropped));
    setCropState({ crop, zoom });
    setCropperOpen(false);
    setError(null);
  };

  const handleCropCancel = () => {
    setCropperOpen(false);
    // Keep an already-pending photo (re-crop case); otherwise return to no-photo state.
    if (!file) {
      setSource(null);
      resetFileInput();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!file) {
      setError("Please add a check-in photo.");
      return;
    }
    if (!text.trim()) {
      setError("Please write a message.");
      return;
    }
    if (fromUserIDs.length === 0) {
      setError("Please choose who this message is from.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const uploadToken = await uploadPhotoBytes(file);

      await postGuestbookMessage({ callerUserID: userId, text: text.trim(), fromUserIDs, uploadToken });

      setText("");
      setFromUserIDs([]);
      setFile(null);
      setPreviewUrl(null);
      setSource(null);
      setCropState(undefined);
      resetFileInput();
      onPosted();
    } catch (err: unknown) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Failed to post message.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const isFirstPost = true; // Placeholder for actual logic to determine if this is the first post

  return (
    <form onSubmit={handleSubmit} className="mb-8 p-1 bg-white shadow-lg">
      <div className="flex justify-between">
        <div className="ml-2 w-full">
          <ExpandableTextArea
            value={text}
            onChange={(v) => setText(v)}
            placeholder="Leave a message on our Guestbook..."
            disabled={isSubmitting}
          />
        </div>
        <div className="flex flex-col items-end">
          <input
            type="file"
            accept="image/*,.heic,.heif"
            onChange={handleFileChange}
            ref={fileInputRef}
            disabled={isSubmitting || converting}
            className="hidden"
            id="guestbook-photo-input"
          />

          {converting ? (
            <span className="w-[103px] h-[140px] flex items-center justify-center text-xs text-sky-400 border border-sky-100">
              Preparing photo…
            </span>
          ) : preview ? (
            <button
              type="button"
              onClick={() => setPhotoMenuOpen(true)}
              disabled={isSubmitting}
              className="disabled:opacity-60"
              aria-label="Change or crop photo"
            >
              <img src={preview} alt="Selected check-in" className="w-[103px] h-[140px] object-cover" />
            </button>
          ) : (
            <label htmlFor="guestbook-photo-input" className="cursor-pointer">
              <Image className="mt-1 mr-2 text-sky-400" size={25} />
            </label>
          )}
        </div>
      </div>
      {fileError && <p className="text-sm text-red-500 ml-2 mt-2">{fileError}</p>}
      {
        (text || preview) && (
          <div className="ml-2">
            <p className="text-xs font-medium text-gray-500 mb-px">From</p>
            <FromUserPillSelect
              options={fromOptions}
              value={fromUserIDs}
              onChange={setFromUserIDs}
              disabled={isSubmitting}
              loading={fromOptionsLoading}
            />
          </div>
        )
      }
      {isFirstPost && <p className="text-sm text-sky-600 mt-2 ml-2">Your check-in photo will be printed as an insta photo & delivered to you during the reception. </p>}
      <p className="text-xs text-amber-700 mt-2 ml-2">{DEMO_LOCAL_UPLOAD_NOTE}</p>
      {error && <p className="text-sm text-red-500 ml-2 mt-3">{error}</p>}
      {
        (text || preview) && (
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full mt-3 rounded-full bg-sky-400 hover:bg-sky-500 text-white py-2 text-sm font-medium disabled:opacity-60"
        >
          {isSubmitting ? "Posting..." : "Post to Guestbook"}
        </button>
        )
      }

      <GuestbookPhotoCropper
        open={cropperOpen}
        imageSrc={sourceImageSrc}
        initialCrop={cropState}
        onCancel={handleCropCancel}
        onComplete={handleCropComplete}
      />

      <AnimatePresence>
        {photoMenuOpen && (
          <motion.div
            className="fixed inset-0 z-50 flex items-end justify-center"
            initial={{ backgroundColor: "rgba(0,0,0,0)" }}
            animate={{ backgroundColor: "rgba(0,0,0,0.3)" }}
            exit={{ backgroundColor: "rgba(0,0,0,0)" }}
            onClick={() => setPhotoMenuOpen(false)}
          >
            <motion.div
              className="w-full sm:max-w-sm bg-white rounded-t-2xl sm:rounded-2xl sm:mb-4 overflow-hidden pb-[calc(env(safe-area-inset-bottom)+0.5rem)]"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "tween", duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => {
                  setPhotoMenuOpen(false);
                  setCropperOpen(true);
                }}
                className="flex w-full items-center gap-3 px-5 py-4 text-left text-sm text-gray-700 hover:bg-gray-50"
              >
                <Crop size={18} className="text-sky-400" />
                Crop image
              </button>
              <div className="h-px bg-gray-100" />
              <button
                type="button"
                onClick={() => {
                  setPhotoMenuOpen(false);
                  fileInputRef.current?.click();
                }}
                className="flex w-full items-center gap-3 px-5 py-4 text-left text-sm text-gray-700 hover:bg-gray-50"
              >
                <ImagePlus size={18} className="text-sky-400" />
                Change image
              </button>
              <div className="h-px bg-gray-100" />
              <button
                type="button"
                onClick={() => setPhotoMenuOpen(false)}
                className="w-full px-5 py-4 text-center text-sm font-medium text-gray-500 hover:bg-gray-50"
              >
                Cancel
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </form>
  );
};

export default GuestbookForm;
