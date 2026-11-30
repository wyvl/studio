import { useState, useEffect, useRef } from "react";

import MusicPlayer from './components/MusicPlayer';
import useIsInViewport from './hooks/useIsInViewport'
import useOrientation from './hooks/useOrientation'
import LoadingPage from './LoadingPage';
import HomePage, { Invitation } from './HomePage';
import CoverTab from "./tabs/CoverTab";
import InvitationTab from "./tabs/InvitationTab";
import DetailsTab from "./tabs/DetailsTab";
import MapTab from "./tabs/MapTab";
import RSVPTab from "./tabs/RSVPTab";
import { getInviteCode } from "./utils/inviteCode";
import { fetchInvitationByInvite, GuestPayload } from "./utils/invitation";
import { IMAGE_URLS } from "./data/firstPaintImages";

const FALLBACK_INVITATION: Invitation = {
  invite: "",
  messageTopFirst: "We’re getting married in paradise! Tiny beach chapel 💍 → palm-tree reception 🍹💃🕺",
  messageTopSecond: "We would love you to come and celebrate with us:",
  messageMiddle: "Love, laughter, and maybe a little beachside magic 🌊✨",
  messageEnding: "Can’t wait to celebrate together!"
};

function InvitationApp() {
  const stage = "rsvpOpen"; //rsvpOpen //saveTheDate

  const [showVolumeSetting, setShowVolumeSetting] = useState(false);
  const [volume, setVolume] = useState(50);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const hideSliderTimeout = useRef<NodeJS.Timeout | null>(null);
  const isInvitationVisible = useIsInViewport("invitation-white");
  const isCoverVisible = useIsInViewport("cover");
  const isRsvpVisible = useIsInViewport("rsvp");
  const [isPastRsvp, setIsPastRsvp] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isMobile, setIsMobile] = useState(true);
  const [invitation, setInvitation] = useState<Invitation>(FALLBACK_INVITATION);
  const [isFirstPlay, setIsFirstPlay] = useState(false);
  const orientation = useOrientation();
  const rsvpRef = useRef<HTMLDivElement | null>(null);

  const scrollToRsvp = () => {
    rsvpRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    setIsMobile(/Mobi|Android/i.test(navigator.userAgent))

    const inviteCode = getInviteCode();

    const initGuest = async () => {
      let selectedInvitation: GuestPayload | null = null;

      if (inviteCode) {
        try {
          selectedInvitation = await fetchInvitationByInvite(inviteCode);
        } catch (error) {
          console.error("Error fetching guest details:", error);
        }
      }

      if (selectedInvitation) {
        setInvitation(selectedInvitation);
      } else {
        setInvitation(FALLBACK_INVITATION);
      }
    };

    initGuest();

    let loadedCount = 0;

    IMAGE_URLS.forEach((url) => {
      const img = new Image();
      img.src = url;

      img.onload = img.onerror = () => {
        loadedCount++;
        if (loadedCount === IMAGE_URLS.length) {
          // wait 3 seconds, then set isLoading to false
          const timer = setTimeout(() => {
            setIsLoading(false);
          }, 1000);

          // cleanup timer when component unmounts
          return () => clearTimeout(timer);
        }
      };
    });
  }, []);

  const handleVolumeChange = (val: number) => {
    setVolume(val);
    // Clear previous timeout if it exists
    if (hideSliderTimeout.current) {
      clearTimeout(hideSliderTimeout.current);
    }

    // Set a new timeout
    hideSliderTimeout.current = setTimeout(() => {
      setShowVolumeSetting(false);
    }, 3000);
  };

  useEffect(() => {
    // Clear previous timeout if it exists
    if (hideSliderTimeout.current) {
      clearTimeout(hideSliderTimeout.current);
    }

    // Set a new timeout
    hideSliderTimeout.current = setTimeout(() => {
      setShowVolumeSetting(false);
    }, 5000);
  }, [showVolumeSetting]);

  // iOS Safari ignores HTMLMediaElement.volume (locked to hardware buttons),
  // so route playback through a GainNode, which iOS does let us control.
  const ensureAudioGraph = () => {
    if (!audioRef.current || audioContextRef.current) return;

    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioContextClass) return;

    const context = new AudioContextClass();
    const source = context.createMediaElementSource(audioRef.current);
    const gainNode = context.createGain();

    source.connect(gainNode).connect(context.destination);

    audioContextRef.current = context;
    gainNodeRef.current = gainNode;
  };

  const setPlaybackVolume = (nextVolume: number) => {
    if (gainNodeRef.current) {
      gainNodeRef.current.gain.value = nextVolume / 100
    } else if (audioRef.current) {
      audioRef.current.volume = nextVolume / 100
    }
  };

  useEffect(() => {
    setPlaybackVolume(volume);
  }, [volume]);

  const handlePauseClick = () => {
    if (audioRef.current) {
      audioRef.current.pause()
      setIsPlaying(false)

      // iOS Web Audio keeps pulling from the MediaElementSourceNode after
      // pause, which can leave playback stuck/glitchy with audible noise.
      // Suspending the context stops processing until play resumes it.
      if (audioContextRef.current?.state === "running") {
        audioContextRef.current.suspend();
      }
    }
  }

  const handlePlayClickForDesktop = () => {
    setIsFirstPlay(true)
    handlePlayClick()
  };

  const handlePlayClick = () => {
    if (!audioRef.current) return;

    ensureAudioGraph();
    if (audioContextRef.current?.state === "suspended") {
      audioContextRef.current.resume();
    }

    const nextVolume = volume || 50;

    if (!volume) {
      setVolume(nextVolume)
    }

    setPlaybackVolume(nextVolume);
    audioRef.current
      .play()
      .then(() => {
        setIsPlaying(true)
        setShowVolumeSetting(true)
      })
      .catch((err) => {
        console.warn("Audio play prevented by browser:", err);
      });
  };

  useEffect(() => {
    return () => {
      if (hideSliderTimeout.current) {
        clearTimeout(hideSliderTimeout.current);
      }
    };
  }, []);

  useEffect(() => {
    const updateRsvpPosition = () => {
      const rsvpElement = rsvpRef.current;

      if (!rsvpElement) {
        setIsPastRsvp(false);
        return;
      }

      const rsvpTop = rsvpElement.offsetTop;
      setIsPastRsvp(window.scrollY > rsvpTop);
    };

    updateRsvpPosition();
    window.addEventListener("scroll", updateRsvpPosition, { passive: true });
    window.addEventListener("resize", updateRsvpPosition);

    return () => {
      window.removeEventListener("scroll", updateRsvpPosition);
      window.removeEventListener("resize", updateRsvpPosition);
    };
  }, [isLoading]);

  return (
    <div className={`relative ${isLoading ? 'h-svh w-screen overflow-hidden' : 'overflow-x-hidden'}`} onMouseDown={() => {
      if (!isFirstPlay) {
        handlePlayClickForDesktop()
        setIsFirstPlay(true)
      }
    }}>
      <MusicPlayer
        volume={volume}
        isMobile={isMobile}
        isPlaying={isPlaying}
        showVolumeSetting={showVolumeSetting}
        isInvitationVisible={isInvitationVisible}
        isCoverVisible={isCoverVisible}
        audioRef={audioRef}
        handleVolumeChange={handleVolumeChange}
        handlePauseButtonClicked={() => handlePauseClick()}
        handlePlayButtonClicked={() => handlePlayClickForDesktop()}
        handlePlayButtonClickedForMobile={() => handlePlayClick()}
      />
      <LoadingPage
        isLoading={isLoading}
      />
      <HomePage
        isLoading={isLoading}
        stage={stage}
        invitation={invitation}
        isInvitationVisible={isInvitationVisible}
        isCoverVisible={isCoverVisible}
        isRsvpVisible={isRsvpVisible}
        isPastRsvp={isPastRsvp}
        orientation={orientation}
        handleRsvpClick={scrollToRsvp}
      >
        <>
          <CoverTab isLoading={isLoading} orientation={orientation} />
          {!isLoading && <InvitationTab stage={stage} invitation={invitation} orientation={orientation} />}
          {!isLoading && <MapTab orientation={orientation} />}
          {!isLoading && <DetailsTab orientation={orientation} />}
          {!isLoading && stage == "rsvpOpen" && (
            <RSVPTab rsvpRef={rsvpRef} />
          )}
        </>
      </HomePage>
    </div>
  )
}

export default InvitationApp
