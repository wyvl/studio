import { useLayoutEffect } from "react";

// Per-route <title>, description and the <html data-site / data-variant> attributes that scope
// the site's base styles. Attributes are removed on unmount; the next page sets its own.
export default function useDocumentMeta(site: "portfolio" | "resume", variant: string, title: string, description?: string) {
  useLayoutEffect(() => {
    const html = document.documentElement;
    html.dataset.site = site;
    html.dataset.variant = variant;
    document.title = title;
    if (description) {
      let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
      if (!meta) {
        meta = document.createElement("meta");
        meta.name = "description";
        document.head.appendChild(meta);
      }
      meta.content = description;
    }
    return () => {
      delete html.dataset.site;
      delete html.dataset.variant;
    };
  }, [site, variant, title, description]);
}
