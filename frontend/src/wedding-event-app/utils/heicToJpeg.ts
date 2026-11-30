// HEIC/HEIF handling for the Guestbook create flow. <canvas>/<img> cannot decode HEIC
// on Chrome, Firefox, or Android WebView (only Safari/iOS can), and there is no
// "skip crop" path — so HEIC is normalized to JPEG up front, then the normal crop
// flow runs on the JPEG.

// Sync pre-filter — no import cost. Only when this is true do we pay to load `heic-to`.
// iPhone uploads often report an empty / octet-stream type, mirroring the extension
// fallback already used by resolveUploadContentType.
export function looksLikeHeic(file: File): boolean {
  const type = file.type.toLowerCase();
  if (type === "image/heic" || type === "image/heif") return true;
  if (/\.hei[cf]$/i.test(file.name)) return true;
  if (type === "" || type === "application/octet-stream") return true;
  return false;
}

function baseName(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(0, dot) : name;
}

// Returns a File the browser can decode with <img>/<canvas>. Non-HEIC files pass
// straight through. HEIC files are converted to JPEG via the lazy-loaded `heic-to`.
// Throws `unreadable-image` (or a heic-to error) when the file is genuinely
// undecodable — caller shows the conversion-failure guidance message.
export async function normalizeToDecodableImage(file: File): Promise<File> {
  if (!looksLikeHeic(file)) return file;

  // Native fast path — if the browser can decode it itself (Safari/iOS), keep the
  // original and avoid the big `heic-to` download.
  try {
    await createImageBitmap(file);
    return file;
  } catch {
    // fall through to conversion
  }

  const { heicTo, isHeic } = await import("heic-to");

  if (!(await isHeic(file))) {
    // Not HEIC, and the browser can't decode it either — genuinely broken/unsupported.
    throw new Error("unreadable-image");
  }

  const blob = await heicTo({ blob: file, type: "image/jpeg", quality: 0.9 });
  return new File([blob], baseName(file.name) + ".jpg", { type: "image/jpeg" });
}
