import { useEffect, useState } from "react";
import { motion, useAnimationControls } from "motion/react";
import { House, Image, Crown, Book, CircleUserRound } from "lucide-react";

type NavKey = "home" | "gallery" | "prize" | "guestbook" | "profile";

interface BottomNavProps {
  // Which tab is highlighted, driven by the app's current view so navigations
  // that don't originate from this bar (e.g. tapping a notification) stay in sync.
  active: NavKey;
  onHome: () => void;
  onGallery: () => void;
  onPrize: () => void;
  onGuestbook: () => void;
  onProfile: () => void;
}

const BottomNav: React.FC<BottomNavProps> = ({ active, onHome, onGallery, onPrize, onGuestbook, onProfile }) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const navControls = useAnimationControls();

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    navControls.start({
      scale: isScrolled ? 0.8 : 1,
      transition: { type: "spring", stiffness: 420, damping: 34 },
    });
  }, [isScrolled, navControls]);

  const items: { key: NavKey; label: string; icon: React.ReactNode; onClick: () => void }[] = [
    { key: "home", label: "Home", icon: <House size={20} />, onClick: onHome },
    { key: "gallery", label: "Gallery", icon: <Image size={20} />, onClick: onGallery },
    { key: "prize", label: "Prizes", icon: <Crown size={20} />, onClick: onPrize },
    { key: "guestbook", label: "Guestbook", icon: <Book size={20} />, onClick: onGuestbook },
    { key: "profile", label: "Profile", icon: <CircleUserRound size={20} />, onClick: onProfile },
  ];

  return (
    <div id="event-bottom-nav" className="fixed bottom-1.5 left-1/2 -translate-x-1/2 z-30 origin-bottom">
      <motion.div
        animate={navControls}
        className="origin-bottom min-w-[300px] flex justify-between items-center gap-5 rounded-full border border-white/60 bg-white/40 backdrop-blur-xl px-6 py-3 shadow-[0_8px_32px_rgba(0,0,0,0.12)]"
      >
      {items.map((item) => {
        const isActive = active === item.key;
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => {
              item.onClick();
              const baseScale = isScrolled ? 0.8 : 1;
              navControls.start({
                scale: [baseScale, baseScale * 1.12, baseScale],
                transition: { duration: 0.4, times: [0, 0.5, 1], ease: "easeOut" },
              });
            }}
            aria-label={item.label}
            className="relative flex items-center justify-center w-9 h-9"
          >
            {isActive && (
              <motion.span
                layoutId="bottom-nav-blob"
                className="absolute -inset-y-2 rounded-full my-px h-12 w-16 bg-sky-300"
                transition={{ type: "spring", stiffness: 500, damping: 32 }}
              />
            )}
            <motion.span
              animate={{ scale: isActive ? [1, 1.5, 1.25] : 1 }}
              transition={
                isActive
                  ? { duration: 0.4, times: [0, 0.5, 1], ease: "easeOut" }
                  : { duration: 0.2, ease: "easeOut" }
              }
              className={`relative z-10 ${isActive ? "text-white" : "text-gray-700"}`}
            >
              {item.icon}
            </motion.span>
          </button>
        );
      })}
      </motion.div>
    </div>
  );
};

export default BottomNav;
