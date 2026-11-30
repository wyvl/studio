import { useCallback, useState } from "react";
import { GuestbookMessage } from "../utils/guestbook";

const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "guest";

// Pure browser-side sequential downloads - no backend call. The =d download URLs are
// already on each message (fetched with includeDownloadUrls=true).
function triggerDownload(url: string, filename: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export default function useGuestbookPhotoDownload() {
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const downloadOne = useCallback((url: string, name: string) => {
    setError(null);
    try {
      triggerDownload(url, name);
    } catch (err) {
      console.error(err);
      setError("Some photos couldn't be downloaded.");
    }
  }, []);

  const downloadAll = useCallback(async (messages: GuestbookMessage[]) => {
    const withUrls = messages.filter((m) => m.downloadUrl);
    if (withUrls.length === 0) return;

    setDownloading(true);
    setError(null);
    setProgress({ current: 0, total: withUrls.length });

    for (let i = 0; i < withUrls.length; i++) {
      const m = withUrls[i];
      try {
        triggerDownload(m.downloadUrl as string, `guestbook-${slugify(m.from)}-${m.id}.jpg`);
      } catch (err) {
        console.error(err);
        setError("Some photos couldn't be downloaded.");
      }
      setProgress({ current: i + 1, total: withUrls.length });
      await new Promise((resolve) => setTimeout(resolve, 400));
    }

    setDownloading(false);
    setProgress(null);
  }, []);

  return { downloadOne, downloadAll, downloading, progress, error };
}
