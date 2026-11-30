import { useEffect, useState } from "react";

const useIsInViewport = (id: string) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    let currentElement: HTMLElement | null = null;
    let domObserver: MutationObserver | null = null;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          setIsVisible(entry.isIntersecting);
        });
      },
      { threshold: 0.1 } // how much % of element must be visible
    );

    const observeElement = () => {
      const nextElement = document.getElementById(id);

      if (!nextElement || nextElement === currentElement) {
        return;
      }

      if (currentElement) {
        observer.unobserve(currentElement);
      }

      currentElement = nextElement;
      observer.observe(nextElement);
      setIsVisible(false);

      if (domObserver) {
        domObserver.disconnect();
        domObserver = null;
      }
    };

    observeElement();

    if (!currentElement) {
      domObserver = new MutationObserver(() => {
        observeElement();
      });

      domObserver.observe(document.body, {
        childList: true,
        subtree: true
      });
    }

    return () => {
      if (currentElement) {
        observer.unobserve(currentElement);
      }
      if (domObserver) {
        domObserver.disconnect();
      }
      observer.disconnect();
    };
  }, [id]);

  return isVisible;
};

export default useIsInViewport;
