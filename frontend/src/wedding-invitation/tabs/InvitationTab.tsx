import {  motion, useAnimate, useInView } from "motion/react";
import { useState, useEffect, useRef } from "react";

import content from "../data/content.json";
import HiHandWritting, { IAnimationHandler } from "../components/HiHandWritting";
import { clearInviteCode } from "../utils/inviteCode";

interface Invitation {
  messageTopFirst: string;
  messageTopSecond: string;
  messageMiddle: string;
  messageEnding: string;
  guests?:Array<Guest>;

}

interface Guest {
  name: string
}

interface InvitationTabProps {
  invitation: Invitation,
  orientation: string;
  stage: string;
  onNotYou?: () => void;
  autoPlay?: boolean;
  isEventOn?: boolean;
}

const InvitationTab: React.FC<InvitationTabProps> = ({invitation, orientation , stage, onNotYou = clearInviteCode, autoPlay = false, isEventOn = false}) => {
  const hiRef = useRef<SVGElement & IAnimationHandler>(null)

  const [index, setIndex] = useState<number| null>(null);
  const [guestNameLabel, setGuestNameLabel] = useState<string |null>(null);
  const [rsvpMessages, setRsvpMessages] = useState<string[]|null[]>([null, null]);
  const [isFirstPlay, setIsFirstPlay] = useState(true);

  const [ref, animate] = useAnimate()
  const isScrolledIntoView = useInView(ref, { amount: 1 })
  const isInView = autoPlay || isScrolledIntoView

  useEffect(() => {
    if (isInView && isFirstPlay) {
      const startAnimation = async () => {
        if (orientation == 'landscape') {
          await animate("img.chapel-bg", { opacity: 1, y: 0 }, { duration: 0.4 })
          await animate("img.chapel", { opacity: 1, x: 0 }, { duration: 0.8 })
        }

        if (!isEventOn) {
          hiRef.current?.startAnimation()
          animate("div.hi", { opacity: 1, y: 0 }, { duration: 0.8 })
        }
        await animate("div.guestName", { opacity: 1, y: 0 }, { duration: 0.8 })
        await animate("div.messageTopFirst", { opacity: 1, y: 0 }, { duration: 0.8 })
        await animate("div.messageTopSecond", { opacity: 1, y: 0 }, { duration: 0.8 })
        await animate("div.messageMiddle", { opacity: 1, y: 0 }, { duration: 0.8 })
        if (!isEventOn) {
          await animate("div.rsvpMessages", { opacity: 1, y: 0 }, { duration: 0.8 })
          await animate("div.messageEnding", { opacity: 1, y: 0 }, { duration: 0.8 } )
        }

        if (isEventOn || guestNameLabel) {
          await animate("div.notYou", { opacity: 1, y: 0 }, { duration: 0.3 } )
        }
      }
      startAnimation()
      setIsFirstPlay(false)
    }

    if (!isFirstPlay) {
      if (isInView) {
        hiRef.current?.startAnimation()
      } else {
        hiRef.current?.resetAnimation()
      }
    }

  }, [animate, guestNameLabel, isEventOn, isFirstPlay, isInView, orientation])

  const formatGuestNames = (guests?: string[]) => {
    if (!guests || guests.length === 0) return null;
    if (guests.length === 1) return guests[0];
    if (guests.length === 2) return guests.join(" & ");
    const last = guests[guests.length - 1];
    return `${guests.slice(0, -1).join(", ")} & ${last}`;
  };

  const formatRsvpMessages = (index: number|null) => {
    if (index == null ){ return [null, null]}
    if (content.rsvpMessages[index].includes(' or ')){
      const [a, b ] = content.rsvpMessages[index].split(' or ')
      return [a, 'or '+b]
    }
    return content.rsvpMessages[index].split(' - ')
  };

  const handleNotYouClicked = () => {
    onNotYou();
  };

  useEffect(() => {
    setIndex(Math.floor(Math.random() * content.rsvpMessages.length)) //get random number for content.rsvpMessages
    setGuestNameLabel(formatGuestNames(invitation.guests && invitation.guests.map(guest => guest.name)))
    setRsvpMessages(formatRsvpMessages(index))
  }, [invitation, index]);

  return (
    <div ref={ref} id='invitation' className={`w-screen text-center relative ${orientation=='landscape' && 'grid grid-cols-2 items-center justify-center gap-4 max-w-[1280px] mx-auto mt-20'}`}>
      {
        orientation == 'landscape' &&
        <div className="relative ml-[5vw]">
          <motion.img
              className="chapel-bg w-screen h-auto"
              initial={{ opacity: 0, y: 10 }}
              // whileInView={{ opacity: 1, y: 0 }}
              // transition={{ duration: 0.4, delay:0.3 }}
              // viewport={{ once: true, amount: 0.3 }}
              src="/wedding-invitation/chapel-bg.png"
            />
          <motion.img
            className="chapel w-screen h-auto absolute inset-0 pointer-events-none select-none"
            initial={{ opacity: 0, x: -50 }}
            // whileInView={{ opacity: 1, x: 0 }}
            // transition={{ duration: 0.8, delay:0.8 }}
            // viewport={{ once: true, amount: 0.3 }}
            src="/wedding-invitation/chapel.png"
          />
        </div>
      }
      <div className={`px-2 ${orientation=='landscape' ? 'mt-10 pb-10' : 'mt-2 pb-8'}`} id='invitation-white'>
        {!isEventOn && (
          <motion.div
            className="hi mx-auto w-[80px] py-1  "
            initial={{ opacity: 0, y: 10 }}
            // whileInView={{ opacity: 1, y: 0 }}
            // transition={{ duration: 0.4, delay:0.3 }}
            // viewport={{ once: true, amount: 0.3 }}
            key="hi"
          ><HiHandWritting ref={hiRef} /></motion.div>
        )}
        <motion.div
          className="guestName text-blue-400 text-4xl sacramento-regular my-3 text-balance"
          initial={{ opacity: 0, y: 10 }}
          // whileInView={{ opacity: 1, y: 0 }}
          // transition={{ duration: 0.4, delay:1 }}
          // viewport={{ once: true, amount: 0.3 }}
          key="guestName"
        >{guestNameLabel}</motion.div>
        <motion.div
          className="messageTopFirst text-sky-700 text-xs font-serif text-balance"
          initial={{ opacity: 0, y: 10 }}
          // whileInView={{ opacity: 1, y: 0 }}
          // transition={{ duration: 0.4, delay:1.5 }}
          // viewport={{ once: true, amount: 0.3 }}
          key="messageTopFirst"
        >{invitation.messageTopFirst}</motion.div>
        <motion.div
          className="messageTopSecond text-sky-700 text-base font-serif my-3 text-balance"
          initial={{ opacity: 0, y: 10 }}
          // whileInView={{ opacity: 1, y: 0 }}
          // transition={{ duration: 0.4 , delay:2}}
          // viewport={{ once: true, amount: 0.3 }}
          key="messageTopSecond"
        >{invitation.messageTopSecond}</motion.div>
        <motion.div
          className="messageMiddle text-sky-700 text-sm font-serif text-balance"
          initial={{ opacity: 0, y: 10 }}
          // whileInView={{ opacity: 1, y: 0 }}
          // transition={{ duration: 0.4  , delay:2.5}}
          // viewport={{ once: true, amount: 0.3 }}
          key="messageMiddle"
        >{invitation.messageMiddle}</motion.div>
        {!isEventOn && (
          <motion.div
            className='rsvpMessages text-blue-500 text-xs font-serif my-3 text-balance'
            initial={{ opacity: 0, y: 10 }}
            // whileInView={{ opacity: 1, y: 0 }}
            // transition={{ duration: 0.4 , delay:3}}
            // viewport={{ once: true, amount: 0.3 }}
            key="rsvpMessages"
          >
            {stage == 'saveTheDate' && <p>RSVP will be available soon...</p>}
            {stage !== 'saveTheDate' && <p>{rsvpMessages[0]}</p>}
            {stage !== 'saveTheDate' && <p>{rsvpMessages[1]}</p>}
          </motion.div>
        )}
        {!isEventOn && (
          <motion.div
            className="messageEnding text-sky-700 text-base font-serif mt-1 text-balance"
            initial={{ opacity: 0, y: 10 }}
            // whileInView={{ opacity: 1, y: 0 }}
            // transition={{ duration: 0.4  , delay:3}}
            // viewport={{ once: true, amount: 0.3 }}
            key="messageEnding"
          >{invitation?.messageEnding}
          </motion.div>
        )}
        {
          (isEventOn || guestNameLabel) &&
          (
            <motion.div
              className='underline notYou w-full text-xs text-sky-400 text-[10px] font-serif my-3 text-balance z-[999] cursor-pointer hover:text-sky-500 pointer-events-auto text-center'
              initial={{ opacity: 0, y: 10 }}
              // animate={{ opacity: 1, y: 0 }}
              // transition={{ duration: 0.3, delay:6.85 }}
              key="notYou"
              onClick={handleNotYouClicked}
            >Opps not {guestNameLabel || "you"}?
            </motion.div>
          )
        }
      </div>
    </div>
  );
};

export default InvitationTab;
