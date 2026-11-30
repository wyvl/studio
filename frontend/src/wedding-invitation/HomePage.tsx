import {  motion, AnimatePresence} from "motion/react";
import { ReactNode , useState, useEffect, useRef} from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

import WavyText from './components/WavyText';
import content from "./data/content.json";

interface Invitation {
  invite: string;
  messageTopFirst: string;
  messageTopSecond: string;
  messageMiddle: string;
  messageEnding: string;
}

interface HomePageProps {
  isLoading: boolean;
  children: ReactNode,
  stage: string,
  invitation: Invitation,
  isInvitationVisible: boolean,
  isCoverVisible: boolean,
  isRsvpVisible: boolean,
  isPastRsvp: boolean,
  orientation: string,
  handleRsvpClick: () => void
}

const HomePage: React.FC<HomePageProps> = ({
  isLoading = true,
  children,
  stage,
  invitation,
  isInvitationVisible,
  isCoverVisible,
  isRsvpVisible,
  isPastRsvp,
  orientation,
  handleRsvpClick
}) => {
  const [hasScrolled, setHasScrolled] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      setHasScrolled(true);
    };

    window.addEventListener("scroll", handleScroll);

    // cleanup on unmount
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleClickOutside = (event: MouseEvent) => {
    if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
      setIsModalOpen(false); // Close the modal
    }
  };

  useEffect(() => {
    if (isModalOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    } else {
      document.removeEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isModalOpen]);
  
  const handleClick = () => {
    setIsModalOpen(true); // Show the modal
  };

  // Determine if any content should be visible in the bottom container
  const shouldShowBottomContent =
    (stage === 'rsvpOpen' && hasScrolled && !isModalOpen && !isRsvpVisible) ||
    (stage === 'saveTheDate' && hasScrolled && !isModalOpen);

  const index = Math.floor(Math.random() * content.rsvpMessages.length); //get random number for content.rsvpMessages
    const messageForGuest = [
      invitation?.messageTopFirst,
      ' ',
      invitation?.messageTopSecond,
      ' ',
      content.eventDetails,
      ' ',
      invitation?.messageMiddle,
      ' ',
      content.rsvpMessages[index],
      invitation?.messageEnding,
    ].join('\n');

  // Must be in UTC format YYYYMMDDTHHMMSSZ
  const start = "20300105T233000Z";
  const end = "20300106T050000Z";
  const customLink = invitation.invite === '' ? '' : '/?invite='+invitation.invite
  const linkForGuest = window.location.origin+customLink
  const title = "🌴 Demo & Demo1 Wedding Celebration 💍"
  const details = `${messageForGuest}\nCheck more details on : ${linkForGuest}`
  const location = "9 Veivers Rd, Palm Cove QLD 4879, Australia"

  const handleGoogleCalendar = () => {
    const titleUri = encodeURIComponent(title);
    const detailsUri = encodeURIComponent(details);
    const locationUri = encodeURIComponent(location);
    const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${titleUri}&dates=${start}/${end}&details=${detailsUri}&location=${locationUri}`;

    window.open(url, "_blank", "noopener,noreferrer");
    setIsModalOpen(false); // Close the modal
  };

  const handleAppleCalendar = () => {
    const icsContent = `
BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Your App//NONSGML v1.0//EN
BEGIN:VEVENT
UID:${Date.now()}@yourapp.com
DTSTAMP:${start}
DTSTART:${start}
DTEND:${end}
SUMMARY:${title}
DESCRIPTION:${details.replaceAll('\n', '\\n')}
LOCATION:${location}
END:VEVENT
END:VCALENDAR
    `.trim();

    const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "event.ics";
    link.click();
    setIsModalOpen(false); // Close the modal
  };

  return (
    <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: !isLoading ? 1 : 0 }}
        transition={{ delay: 0.3, duration: 0.6, ease: "easeInOut" }}
        className={orientation =='landscape' ?'w-screen bg-fixed bg-cover bg-center relative': 'relative' }
        style={orientation =='landscape' ? { backgroundImage: "url('/shared/wedding/paper-texture.png')" }: {}}
      >
        {
          orientation =='portrait' &&
          <div className="fixed inset-0" >
            <img
              className="w-auto h-screen"
              src='/shared/wedding/paper-texture.png'
            />
          </div>
        }

        <div className='overflow-x-hidden -mt-10 pb-20' >
        {children}
        </div>

      <div className={`fixed bottom-0 pb-2 pt-10 mx-auto text-center w-full z-100 delay-[1s,250ms] cursor-pointer transition duration-500 ease-in-out ${!shouldShowBottomContent ? 'pointer-events-none' : ''} ${isRsvpVisible ? '' : (isInvitationVisible || !isCoverVisible ? 'text-blue-400 gradient-white': 'text-blue-100 gradient-blue')}`}>

        {
          stage === 'rsvpOpen' &&

          <AnimatePresence>
            {
              hasScrolled && !isModalOpen && !isRsvpVisible &&
              <motion.div
                className={`${isInvitationVisible || !isCoverVisible ? 'text-blue-400' : 'text-blue-100'}`}
                initial={{ opacity: 0, y: 60 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                onClick={handleRsvpClick}
               >
                <WavyText text="RSVP" className='mx-auto text-center text-3xl' />
                {isPastRsvp ? (
                  <ChevronUp className='-mt-2 mx-auto text-center transition animate-bounce duration-15 ease-in-out' size={32} strokeWidth={2} />
                ) : (
                  <ChevronDown className='-mt-2 mx-auto text-center transition animate-bounce duration-15 ease-in-out' size={32} strokeWidth={2} />
                )}
              </motion.div>
            }
          </AnimatePresence>
        }

        {
          stage === 'saveTheDate' &&
          <AnimatePresence>
            {
              hasScrolled && !isModalOpen &&
              <motion.div
                initial={{ opacity: 0, y: 60 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                onClick={handleClick}
               >
                <WavyText text="Save  the  Date" className='mx-auto text-center text-3xl  ' />
                <div className='mx-auto text-lg text-center animate-bounce duration-15 vibur-regular  transition duration-500 ease-in-out' > click me!</div>
              </motion.div>
            }
          </AnimatePresence>

        }

        {isModalOpen && (
          <div className="modal-container">
            <motion.div
              className="modal p-2 font-serif"
              ref={modalRef}
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ duration: 0.5, ease: "easeInOut" }}
            >
              <motion.button
                className = {`modal-button block w-full p-2 rounded-md shadow-sm ${isInvitationVisible || !isCoverVisible ? 'text-white bg-sky-400/50 shadow-sky-700/40' : 'bg-white/50 shadow-sky-600/30 text-sky-500' }`}
                onClick={handleGoogleCalendar}
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ delay: 0.1, duration: 0.4, ease: "easeInOut" }}
              >
                Google Calendar
              </motion.button>
              <motion.button
                className = {`modal-button block w-full p-2 rounded-md shadow-sm mt-2 ${isInvitationVisible || !isCoverVisible ? 'text-white bg-sky-400/50 shadow-sky-700/40' : 'bg-white/50 shadow-sky-600/30 text-sky-500' }`}
                onClick={handleAppleCalendar}
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ delay: 0.2, duration: 0.4, ease: "easeInOut" }}
              >
                Apple Calendar
              </motion.button>
            </motion.div>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default HomePage;

export {
  Invitation
}
