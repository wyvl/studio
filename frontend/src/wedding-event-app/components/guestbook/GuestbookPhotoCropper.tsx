import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import Cropper, { type Area, type Point } from "react-easy-crop";
import { GUESTBOOK_PHOTO_ASPECT, cropImageToFile } from "../../utils/cropImage";

export interface CropState {
  crop: Point;
  zoom: number;
}

interface GuestbookPhotoCropperProps {
  open: boolean;
  imageSrc: string | null;
  initialCrop?: CropState;
  onCancel: () => void;
  onComplete: (result: { file: File } & CropState) => void;
}

const GuestbookPhotoCropper: React.FC<GuestbookPhotoCropperProps> = ({
  open,
  imageSrc,
  initialCrop,
  onCancel,
  onComplete,
}) => {
  const [crop, setCrop] = useState<Point>(initialCrop?.crop ?? { x: 0, y: 0 });
  const [zoom, setZoom] = useState<number>(initialCrop?.zoom ?? 1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Restore (or reset) crop position each time the modal opens — the component stays
  // mounted between opens so the useState initializers above only run once.
  useEffect(() => {
    if (open) {
      setCrop(initialCrop?.crop ?? { x: 0, y: 0 });
      setZoom(initialCrop?.zoom ?? 1);
      setError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleUsePhoto = async () => {
    if (!imageSrc || !croppedAreaPixels) return;
    setBusy(true);
    setError(null);
    try {
      const file = await cropImageToFile(imageSrc, croppedAreaPixels);
      onComplete({ file, crop, zoom });
    } catch (err) {
      console.error(err);
      setError("Couldn't prepare the photo — try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {open && imageSrc && (
        <motion.div
          className="fixed inset-0 z-50 flex flex-col bg-black"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="relative flex-1">
            <Cropper
              image={imageSrc}
              crop={crop}
              zoom={zoom}
              aspect={GUESTBOOK_PHOTO_ASPECT}
              minZoom={1}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={(_, areaPixels) => setCroppedAreaPixels(areaPixels)}
            />
          </div>

          <div className="bg-black px-5 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-4">
            <p className="text-center text-xs text-white/60 mb-3">
              Drag to reposition, pinch or use the slider to zoom. Your photo will be
              printed as an instax mini.
            </p>
            <input
              type="range"
              min={1}
              max={3}
              step={0.01}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              aria-label="Zoom"
              className="w-full mb-4 accent-sky-400"
            />
            {error && <p className="text-center text-sm text-red-400 mb-3">{error}</p>}
            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={onCancel}
                disabled={busy}
                className="px-5 py-2 rounded-full border border-white/30 text-white text-sm disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleUsePhoto}
                disabled={busy || !croppedAreaPixels}
                className="px-5 py-2 flex-auto max-w-[220px] rounded-full bg-sky-400 hover:bg-sky-500 text-white text-sm font-medium disabled:opacity-60"
              >
                {busy ? "Preparing photo…" : "Use photo"}
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default GuestbookPhotoCropper;
