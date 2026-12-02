import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Volume2, VolumeX } from "lucide-react";
import { SOUND_TOGGLE } from "../data/sound";
import type { HeroTheme } from "../hooks/useHeroTheme";
import useDesk from "../hooks/useDesk";
import useSoundEnabled from "../hooks/useSoundEnabled";
import { setSoundEnabled, unlockSound } from "../utils/sound";

type SoundToggleProps = { theme: HeroTheme; docked: boolean };

const enter = { opacity: 0, x: SOUND_TOGGLE.slideX };
const shown = { opacity: 1, x: 0 };
const transition = { duration: SOUND_TOGGLE.durationSec };

// Sound on/off, top-left: the look and slide of the wedding invitation's music player, re-implemented (on/off only).
// Below 1024px the compact dock starts at the top and covers this corner, so the button shows only while the dock
// is docked at the bottom, and slides out again when it returns to the top (owner, 2026-12-01).
// It stays hidden until the visitor's first click / tap / key press on the page (the gesture that unlocks audio;
// owner, 2026-12-01), then slides in from the left and follows the rules above.
// Reduced motion: MotionConfig (PortfolioTop) drops the slide and keeps the fade.
export default function SoundToggle({ theme, docked }: SoundToggleProps) {
  const desk = useDesk();
  const on = useSoundEnabled();
  const interacted = useHasInteracted();
  const visible = interacted && (desk || docked);
  const Icon = on ? Volume2 : VolumeX;

  return (
    <div className="pointer-events-none fixed inset-0 z-50">
      <AnimatePresence>
        {visible && (
          <motion.button
            key="sound-toggle"
            type="button"
            aria-label="Sound"
            aria-pressed={on}
            data-no-click-glow
            initial={enter}
            animate={shown}
            exit={enter}
            transition={transition}
            onClick={() => {
              unlockSound();
              setSoundEnabled(!on);
            }}
            className="pointer-events-auto absolute m-2 cursor-pointer rounded-full hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
            style={{
              top: "env(safe-area-inset-top)",
              left: "env(safe-area-inset-left)",
              color: SOUND_TOGGLE.ink[theme],
            }}
          >
            <AnimatePresence initial={false} mode="popLayout">
              <motion.span key={on ? "on" : "off"} className="block" initial={enter} animate={shown} exit={enter} transition={transition}>
                <Icon aria-hidden size={SOUND_TOGGLE.size} strokeWidth={SOUND_TOGGLE.strokeWidth} />
              </motion.span>
            </AnimatePresence>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}

// true once the visitor has clicked, tapped or pressed a key anywhere on the page (and stays true for the page view)
function useHasInteracted(): boolean {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (done) return;
    const events = ["pointerdown", "keydown"] as const;
    const on = () => setDone(true);
    events.forEach((e) => window.addEventListener(e, on, { capture: true, passive: true }));
    return () => events.forEach((e) => window.removeEventListener(e, on, true));
  }, [done]);
  return done;
}
