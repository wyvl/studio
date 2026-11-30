import { resolveUploadContentType } from '../../../wedding-event-app/utils/photoTokenManager';
import { DEMO_MAX_UPLOAD_BYTES, DEMO_VIDEO_TYPES } from './config';

// Demo upload limits (MP4/WebM-only video, 100 MB per file). Checked at file-pick time
// so the user sees why; the mock /v1/uploads re-checks them as a backstop.

export const DEMO_VIDEO_TYPE_MESSAGE = 'The demo only supports MP4 and WebM videos.';
export const DEMO_FILE_TOO_LARGE_MESSAGE = 'The demo accepts files up to 100 MB.';

export function isDemoVideoTypeRejected(contentType: string): boolean {
  return contentType.startsWith('video/') && !DEMO_VIDEO_TYPES.includes(contentType);
}

export function isDemoFileTooLarge(size: number): boolean {
  return size > DEMO_MAX_UPLOAD_BYTES;
}

// Returns the user-facing rejection message for a picked file, or null if allowed.
export function checkDemoUpload(file: File): string | null {
  const contentType = resolveUploadContentType(file);
  if (isDemoVideoTypeRejected(contentType)) {
    return `${DEMO_VIDEO_TYPE_MESSAGE} ${file.name} is ${contentType}.`;
  }
  if (isDemoFileTooLarge(file.size)) {
    const mb = Math.round((file.size / (1024 * 1024)) * 10) / 10;
    return `${DEMO_FILE_TOO_LARGE_MESSAGE} ${file.name} is ${mb} MB.`;
  }
  return null;
}
