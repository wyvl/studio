import { useEffect, useState } from "react";

const getOrientation = () =>
  window.innerWidth > window.innerHeight ? "landscape" : "portrait";

export default function useOrientation() {
  const [orientation, setOrientation] = useState(getOrientation());

  useEffect(() => {
    const handleResize = () => setOrientation(getOrientation());
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return orientation;
}
