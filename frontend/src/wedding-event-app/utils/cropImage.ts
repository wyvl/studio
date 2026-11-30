// instax mini printable image area is 46 mm × 62 mm (portrait). Used as width / height.
// "1:1.35" in the user story is the rounded description; 46/62 ≈ 0.7419 is what prints
// correctly. Use this one value everywhere the crop frame is drawn or enforced.
export const GUESTBOOK_PHOTO_ASPECT = 46 / 62; // ≈ 0.741935

export interface PixelCrop {
  x: number;
  y: number;
  width: number;
  height: number;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Failed to load image for cropping"));
    img.src = src;
  });
}

// Renders the pixelCrop region of imageSrc onto a canvas (downscaled so the long edge
// is <= maxLongEdge, never upscaled) and exports it as a JPEG File. Pure browser code —
// throws on failure, caller catches.
export async function cropImageToFile(
  imageSrc: string,
  pixelCrop: PixelCrop,
  opts?: { fileName?: string; maxLongEdge?: number; quality?: number },
): Promise<File> {
  const { fileName = "guestbook-photo.jpg", maxLongEdge = 1600, quality = 0.9 } = opts ?? {};

  const image = await loadImage(imageSrc);

  const cropWidth = Math.max(1, Math.round(pixelCrop.width));
  const cropHeight = Math.max(1, Math.round(pixelCrop.height));

  const longEdge = Math.max(cropWidth, cropHeight);
  const scale = longEdge > maxLongEdge ? maxLongEdge / longEdge : 1;
  const outWidth = Math.max(1, Math.round(cropWidth * scale));
  const outHeight = Math.max(1, Math.round(cropHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = outWidth;
  canvas.height = outHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");

  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    outWidth,
    outHeight,
  );

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/jpeg", quality);
  });
  if (!blob) throw new Error("Failed to export cropped image");

  return new File([blob], fileName, { type: "image/jpeg" });
}
