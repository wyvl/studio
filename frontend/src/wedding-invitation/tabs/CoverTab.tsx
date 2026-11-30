import { motion, AnimatePresence, useAnimate, useInView } from "motion/react";
import { useState, useEffect} from "react";

interface CoverTabProps {
  isLoading: boolean;
  orientation: string;
}

interface OrientationCoverTabProps {
  isLoading: boolean;
}

const CoverTab: React.FC<CoverTabProps> = ({isLoading, orientation}) => {
  if (orientation == 'landscape'){
    return <LandscapeCoverTab isLoading={isLoading}/>
  }
  if (orientation == 'portrait'){
    return <PortraitCoverTab isLoading={isLoading}/>
  }
}

const LandscapeCoverTab: React.FC<OrientationCoverTabProps> = ({isLoading}) => {
  const [ratio, setRatio] = useState(1.9)
  
  const [ref, animate] = useAnimate()
  const isInView = useInView(ref, { once: true, amount: 0.8 })

  useEffect(() => {
    if (isInView && !isLoading) {
      const startAnimation = async () => {
        await new Promise(resolve => setTimeout(resolve, 1500));
        await animate("span.cover-title-1", { opacity: 1, y: 0 }, { duration: 0.6 })
        await animate("span.cover-title-2", { opacity: 1, y: 0 }, { duration: 0.6 })
        await animate("img.logo", { opacity: 1 , scale:1 }, { duration: 1 })

        animate("img.logo-and", { opacity: 1 }, { duration: 0.5 })
        animate("span.demo", { opacity: 1, x: 0 }, { duration: 0.5 })
        await animate("span.demo1", { opacity: 1, x: 0 }, { duration: 0.5 })
        
        await animate("span.day", { opacity: 1, y: 0 }, { duration: 0.6 })
        await animate("span.date", { opacity: 1, y: 0 }, { duration: 0.6 })
        await animate("span.year", { opacity: 1, y: 0 }, { duration: 0.6 })
        await animate("span.time", { opacity: 1, y: 0 }, { duration: 0.6 })

        await animate("h1.suburb", { opacity: 1, y: 0 }, { duration: 0.6, delay: 0.5 })
        await animate("span.city", { opacity: 1, y: 0 }, { duration: 0.6 })
        await animate("span.location", { opacity: 1, y: 0 }, { duration: 0.6 })
      }
      startAnimation()
    }
  }, [animate, isInView, isLoading])

  useEffect(() => {
    const handleResize = () => setRatio(window.innerWidth/ window.innerHeight);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [])

  return (
    <div ref={ref} id='cover' className={`relative h-[110vh]`}>      
      <div className='h-[110vh] w-auto flex items-center justify-center'>
        <motion.img
          src="/wedding-invitation/sea-bg.png"
          className="w-[110vh] h-auto -rotate-90 mix-blend-multiply" 
          animate={{ y: [0, 40, 0] }}   // move up then back down
          transition={{
            duration: 7,  // seconds per loop
            repeat: Infinity,  // loop forever
            ease: "easeInOut"
          }}
        />
      </div> 
      <div className={`h-[110vh] w-auto flex items-center justify-end absolute inset-0 ${ratio > 1.88 && 'hidden'}`} >
          <img
            src="/wedding-invitation/sand.png"
            className="w-[110vh] h-auto -rotate-90 " 
          />
      </div>  
      <div className='h-[110vh] w-auto flex items-center justify-end absolute inset-0'>
        <motion.img
          src="/wedding-invitation/wave-3.png"
          className="w-[110vh] h-auto -rotate-90 " 
          animate={{ y: [0, 10, 20] , opacity:[0, 1, 0]}}   // move up then back down
          transition={{
            repeatType: "loop",
            duration: 10,  // seconds per loop
            repeat: Infinity,  // loop forever
            ease: "easeInOut"
          }}
        />
      </div> 
      <div className='h-[110vh] w-auto flex items-center justify-end absolute inset-0'>
        <motion.img
          src="/wedding-invitation/wave-2.png"
          className="w-[110vh] h-auto -rotate-90 " 
          animate={{ y: [0, -12, -30, -12, 0] , opacity:[0, 0.9, 1, 0.9,  0]}}   // move up then back down
          transition={{
            repeatType: "loop",
            duration: 5,  // seconds per loop
            repeat: Infinity,  // loop forever
            ease: "easeInOut"
          }}
        />
      </div> 
      <div className='h-[110vh] w-auto flex items-center justify-end absolute inset-0'>
        <motion.img
          src="/wedding-invitation/wave-1.png"
          className="w-[110vh] h-auto -rotate-90 " 
          animate={{ y: [0, -12, -30, -12, 0] , opacity:[0, 0.9, 1, 0.9,  0]}}   // move up then back down
          transition={{
            repeatType: "loop",
            duration: 5,  // seconds per loop
            repeat: Infinity,  // loop forever
            ease: "easeInOut"
          }}
        />
      </div> 
      <div className='h-[110vh] w-auto flex absolute inset-0 justify-around items-center gap-10"'>
        <div className="w-10"/>
        <div className="h-[110vh] flex-none flex flex-col items-center justify-center">
          <AnimatePresence mode="wait">
            {
              !isLoading && (
                <>
                <motion.span
                  initial={{ opacity: 0, y: 20 }}
                  // animate={{ opacity: 1, y: 0 }}
                  // transition={{ duration: 0.6, delay:0.5 }}
                  className="cover-title-1 text-blue-400 text-[12px] tracking-[6px] noto-serif-tc-400 mt-10"
                >We invite you to be with us as we</motion.span>
                <motion.span
                  initial={{ opacity: 0, y: 20 }}
                  // animate={{ opacity: 1, y: 0 }}
                  // transition={{ duration: 0.6, delay:0.8 }}
                  className="cover-title-2 text-blue-400 text-[12px] tracking-[6px] noto-serif-tc-400"
                >celebrate our new page together</motion.span>
                <div className="relative pt-4 w-[30vw] mx-auto mb-10">
                    <motion.img 
                    initial={{ opacity: 0 }}
                    // animate={{ opacity: 1 }}
                    // transition={{ duration: 0.3, delay:2 }}
                    src="/wedding-invitation/logoAnd.png"
                    className="logo-and absolute"
                    />
                    <motion.img 
                    initial={{ opacity: 0 ,scale:0}}
                    // animate={{ opacity: 1 , scale:1}}
                    // transition={{ duration: 1, delay:1 }}
                    className="logo"
                    src="/wedding-invitation/logo.png"/>
                    <div className="-mt-[5vw] flex justify-around item-center">
                      <motion.span
                      initial={{ opacity: 0, x: -20 }}
                      // animate={{ opacity: 1, x: 0 }}
                      // transition={{ duration: 0.5, delay:2 }}
                      className="demo text-white text-[2vw] tracking-[10px] noto-serif-tc-400"
                      >DEMO</motion.span>
                      <motion.span
                      initial={{ opacity: 0, x: 20 }}
                      // animate={{ opacity: 1, x: 0 }}
                      // transition={{ duration: 0.5, delay:2}}
                      className="demo1 text-white text-[2vw] tracking-[8px] noto-serif-tc-400"
                      >DEMO1</motion.span>
                    </div>
                </div>
              </>)
            }
          </AnimatePresence>
        </div>
        <div className="pt-[20px] flex flex-col items-center gap-0.5 justify-center flex-none">
          <AnimatePresence mode="wait">
            {
              !isLoading && <>
                <motion.span
                initial={{ opacity: 0, y: 20 }}
                // animate={{ opacity: 1, y: 0 }}
                // transition={{ duration: 0.6, delay:2.3 }}
                className="day text-white text-center text-xs tracking-[3px] noto-serif-tc-400"
                >on a Sunday</motion.span>
                <motion.span
                  initial={{ opacity: 0, y: 20 }}
                  // animate={{ opacity: 1, y: 0 }}
                  // transition={{ duration: 0.6, delay:2.6}}
                  className="date text-white text-center text-xs tracking-[3px] noto-serif-tc-400"
                  >Date To Be Announced</motion.span>
                <motion.span
                  initial={{ opacity: 0, y: 20 }}
                  // animate={{ opacity: 1, y: 0 }}
                  // transition={{ duration: 0.6, delay:3}}
                  className="year text-white text-center text-xs tracking-[3px] noto-serif-tc-400"
                  >Stay Tuned</motion.span>
                <motion.span 
                  initial={{ opacity: 0, y: 20 }}
                  // animate={{ opacity: 1, y: 0 }}
                  // transition={{ duration: 0.6, delay:3.3}}
                  className="time text-white text-center text-xs tracking-[3px] noto-serif-tc-400"
                  >at Nine Thirty in the Morning</motion.span>
                  <motion.h1
                  initial={{ opacity: 0, y: 20 }}
                  // animate={{ opacity: 1, y: 0 }}
                  // transition={{ duration: 0.6, delay:3.8}}
                  className="suburb text-white text-center text-3xl tracking-[10px] noto-serif-tc-400 mt-10"
                  >PALM COVE</motion.h1>
                <motion.span
                  initial={{ opacity: 0, y: 20 }}
                  // animate={{ opacity: 1, y: 0 }}
                  // transition={{ duration: 0.6, delay:4.2}}
                  className="city text-white text-center text-base tracking-[4px] noto-serif-tc-400" 
                  >CAIRNS QUEENSLAND</motion.span>
                <motion.span
                  initial={{ opacity: 0, y: 20 }}
                  // animate={{ opacity: 1, y: 0 }}
                  // transition={{ duration: 0.6, delay:4.5}}
                  className="location text-white text-center text-base tracking-[3px] noto-serif-tc-400"
                  >The Great Barrier Reef</motion.span>
              </>
            }
          </AnimatePresence>
        </div>
      </div>  
    </div>
  );
};

const PortraitCoverTab: React.FC<OrientationCoverTabProps> = ({isLoading}) => {

  const [ref, animate] = useAnimate()
  const isInView = useInView(ref, { once: true, amount: 0.2 })

  useEffect(() => {
    if (isInView && !isLoading) {
      const startAnimation = async () => {
        await new Promise(resolve => setTimeout(resolve, 1500));
        await animate("span.cover-title-1", { opacity: 1, y: 0 }, { duration: 0.6 })
        await animate("span.cover-title-2", { opacity: 1, y: 0 }, { duration: 0.6 })
        
        await animate("img.logo", { opacity: 1 , scale: 1 }, { duration: 1 })
        
        animate("span.demo", { opacity: 1, x: 0 }, { duration: 0.5 })
        animate("span.demo1", { opacity: 1, x: 0 }, { duration: 0.5 })
        await animate("img.logo-and", { opacity: 1 }, { duration: 0.5 })
        
        
        await animate("span.day", { opacity: 1, y: 0 }, { duration: 0.6 })
        await animate("span.date", { opacity: 1, y: 0 }, { duration: 0.6 })
        await animate("span.year", { opacity: 1, y: 0 }, { duration: 0.6 })
        await animate("span.time", { opacity: 1, y: 0 }, { duration: 0.6 })

        await animate("h1.suburb", { opacity: 1, y: 0 }, { duration: 0.6, delay: 0.5 })
        await animate("span.city", { opacity: 1, y: 0 }, { duration: 0.6 })
        await animate("span.location", { opacity: 1, y: 0 }, { duration: 0.6 })
      }
      startAnimation()
    }
  }, [animate, isInView, isLoading])

  return (
    <div ref={ref} id='cover' className='w-screen h-auto text-center relative'>
      {/* hidden image to set the wrapper height */}
      <img
        className="w-screen h-auto opacity-0" 
        src='/wedding-invitation/sea-bg.png'
      />

      <img
        className="w-screen h-auto absolute inset-0" 
        src='/wedding-invitation/sand.png'
      />
      <motion.img 
        className="w-screen h-auto absolute mix-blend-multiply inset-0" 
        src='/wedding-invitation/sea-bg.png'
        animate={{ y: [0, 40, 0] }}   // move up then back down
        transition={{
          duration: 7,  // seconds per loop
          repeat: Infinity,  // loop forever
          ease: "easeInOut"
        }}
      />
      <motion.img 
        className="w-screen h-auto absolute mix-blend-multiply inset-0"  
        src='/wedding-invitation/wave-3.png'
        animate={{ y: [0, 10, 20] , opacity:[0, 1, 0]}}   // move up then back down
        transition={{
          repeatType: "loop",
          duration: 10,  // seconds per loop
          repeat: Infinity,  // loop forever
          ease: "easeInOut"
        }}
      />
      <motion.img 
        className="w-screen h-auto absolute inset-0" 
        src='/wedding-invitation/wave-2.png' 
        animate={{ y: [0, -12, -30, -12, 0] , opacity:[0, 0.9, 1, 0.9,  0]}}   // move up then back down
        transition={{
          repeatType: "loop",
          duration: 5,  // seconds per loop
          repeat: Infinity,  // loop forever
          ease: "easeInOut"
        }}
      />
      <motion.img 
        className="w-screen h-auto absolute inset-0" 
        src='/wedding-invitation/wave-1.png' 
        animate={{ y: [0, -20, 0]  , opacity:[0.8, 1, 0.8]}}   // move up then back down
        transition={{
          repeatType: "loop",
          duration: 3,  // seconds per loop
          repeat: Infinity,  // loop forever
          ease: "easeInOut"
        }}
      />
      <motion.img
        className="w-screen h-auto absolute -bottom-8" 
        initial={{ opacity: 0, y: -10 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        viewport={{ once: true, amount: 0.3 }} 
          src="/wedding-invitation/chapel.png"
        />
            
      <div className="w-screen absolute inset-0" >
        <div className="pt-[22svh] flex flex-col justify-between items-center">
          <AnimatePresence mode="wait">
            {
              !isLoading && (
                <>
                <motion.span
                  initial={{ opacity: 0, y: 20 }}
                  // animate={{ opacity: 1, y: 0 }}
                  // transition={{ duration: 0.6, delay:0.5 }}
                  className="cover-title-1 text-blue-400 text-[10px] tracking-[3px] noto-serif-tc-400"
                >We invite you to be with us as we</motion.span>
                <motion.span
                  initial={{ opacity: 0, y: 20 }}
                  // animate={{ opacity: 1, y: 0 }}
                  // transition={{ duration: 0.6, delay:0.8 }}
                  className="cover-title-2 text-blue-400 text-[10px] tracking-[3px] noto-serif-tc-400"
                >celebrate our new page together</motion.span>
                </>
              )
            }
          
          </AnimatePresence>
        </div>

        <AnimatePresence mode="wait">
        {
              !isLoading &&
              <div className="relative pt-4 w-[35svh] mx-auto">
                <motion.img 
                initial={{ opacity: 0 }}
                // animate={{ opacity: 1 }}
                // transition={{ duration: 0.3, delay:2 }}
                src="/wedding-invitation/logoAnd.png"
                className="logo-and absolute"
                />
                <motion.img 
                initial={{ opacity: 0 ,scale: 0}}
                // animate={{ opacity: 1 , scale:1}}
                // transition={{ duration: 1, delay:1 }}
                className="logo"
                src="/wedding-invitation/logo.png"/>
                <div className="-mt-[37px] flex justify-around items-center">
                  <motion.span
                  initial={{ opacity: 0, x: -20 }}
                  // animate={{ opacity: 1, x: 0 }}
                  // transition={{ duration: 0.5, delay:2 }}
                  className="demo text-white text-sm tracking-[8px] noto-serif-tc-400"
                  >DEMO</motion.span>
                  <motion.span
                  initial={{ opacity: 0, x: 20 }}
                  // animate={{ opacity: 1, x: 0 }}
                  // transition={{ duration: 0.5, delay:2}}
                  className="demo1 text-white text-sm tracking-[6px] noto-serif-tc-400"
                  >DEMO1</motion.span>
                </div>
                
            </div>
        }
        </AnimatePresence>

        <div className="pt-[20px] flex flex-col justify-between items-center gap-0.5">
          <AnimatePresence mode="wait">
            {
              !isLoading && <>
                <motion.span
                initial={{ opacity: 0, y: 20 }}
                // animate={{ opacity: 1, y: 0 }}
                // transition={{ duration: 0.6, delay:2.3 }}
                className="day text-white text-[10px] tracking-[3px] noto-serif-tc-400"
                >on a Sunday</motion.span>
                <motion.span
                  initial={{ opacity: 0, y: 20 }}
                  // animate={{ opacity: 1, y: 0 }}
                  // transition={{ duration: 0.6, delay:2.6}}
                  className="date text-white text-[10px] tracking-[3px] noto-serif-tc-400"
                  >Date To Be Announced</motion.span>
                <motion.span
                  initial={{ opacity: 0, y: 20 }}
                  // animate={{ opacity: 1, y: 0 }}
                  // transition={{ duration: 0.6, delay:3}}
                  className="year text-white text-[10px] tracking-[3px] noto-serif-tc-400"
                  >Stay Tuned</motion.span>
                <motion.span 
                  initial={{ opacity: 0, y: 20 }}
                  // animate={{ opacity: 1, y: 0 }}
                  // transition={{ duration: 0.6, delay:3.3}}
                  className="time text-white text-[10px] tracking-[3px] noto-serif-tc-400"
                  >at Nine Thirty in the Morning</motion.span>
              </>
            }
          </AnimatePresence>
        </div>

        <div className="pt-4  flex flex-col justify-between items-center gap-1">
          <AnimatePresence mode="wait">
              {
                !isLoading && <>
                <motion.h1
                  initial={{ opacity: 0, y: 20 }}
                  // animate={{ opacity: 1, y: 0 }}
                  // transition={{ duration: 0.6, delay:3.8}}
                  className="suburb text-white text-2xl tracking-[10px] noto-serif-tc-400"
                  >PALM COVE</motion.h1>
                <motion.span
                  initial={{ opacity: 0, y: 20 }}
                  // animate={{ opacity: 1, y: 0 }}
                  // transition={{ duration: 0.6, delay:4.2}}
                  className="city text-white text-sm tracking-[4px] noto-serif-tc-400" 
                  >CAIRNS QUEENSLAND</motion.span>
                <motion.span
                  initial={{ opacity: 0, y: 20 }}
                  // animate={{ opacity: 1, y: 0 }}
                  // transition={{ duration: 0.6, delay:4.5}}
                  className="location text-white text-sm tracking-[3px] noto-serif-tc-400"
                  >The Great Barrier Reef</motion.span>
                </>
              }
          </AnimatePresence>
        </div>

      </div>     
    </div>
  );
};

export default CoverTab;
