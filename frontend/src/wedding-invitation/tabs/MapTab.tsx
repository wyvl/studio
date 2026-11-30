import { useEffect, useRef, useState} from "react";
import { motion, AnimatePresence, useAnimate, useInView } from "motion/react";

import content from "../data/content.json";

interface MapTabProps {
  orientation: string;
}

const IMAGE_URLS = [
  "/wedding-invitation/map-airplane.png",
  "/wedding-invitation/map-alamanda.png",
  "/wedding-invitation/map-car-ride.png",
  "/wedding-invitation/map-cairns-city.png",
  "/wedding-invitation/map-ceremony.png",
  "/wedding-invitation/map-chapel.png",
  "/wedding-invitation/map-compass.png",
  "/wedding-invitation/map-great-barrier-reef.png",
  "/wedding-invitation/map-kuranda.png",
  "/wedding-invitation/map-palm-cove.png",
  "/wedding-invitation/map-palm-tree-path.png",
  "/wedding-invitation/map-reception.png",
  "/wedding-invitation/map-title.png"
];

const MapTab: React.FC<MapTabProps> = ({orientation}) => {
  const ref = useRef(null)
  const [isLoading, setIsLoading] = useState(true);
  const [orientationClass, setOrientationClass] = useState('mx-auto');
  const [scope, animate] = useAnimate()
  const isInView = useInView(ref, { once: true, amount: 0.8 })

  useEffect(() => {
    if (isInView) {
      const startAnimation = async () => {
        animate("img.map-great-barrier-reef", { y: [0, -10, -18, -8, 0], x: [0, -8, -10, -6, 0] }, {
          duration: 8,
          repeatType: "loop",
          repeat: Infinity,
          ease: "easeInOut"
        })

        animate("img.map-cairns-city", { y: [0, -2, -8, -4, 0], x: [0, -3, -6, -2, 0] }, {
          duration: 4,
          repeatType: "loop",
          repeat: Infinity,
          ease: "easeInOut"
        })

        animate("img.map-palm-cove", { y: [-1, 1, 3, 2, -1], x: [-1, 2, 4, 1, -1] }, {
          duration: 4,
          repeatType: "loop",
          repeat: Infinity,
          ease: "easeInOut"
        })

        await new Promise(resolve => setTimeout(resolve, 1000));

        await animate("img.map-title", { opacity: 1 }, { duration: 1, delay: 0.2 })
        await animate("img.map-compass", { opacity: 1, scale: 1, originX: 0.2, originY: 0.7 }, { duration: 0.8 })
        await animate("img.map-kuranda", { opacity: 1 }, { duration: 1 })
        await animate("img.map-chapel", { opacity: 1 }, { duration: 1 })
        await animate("img.map-ceremony", { opacity: 1, scale: 1, originX: 0.28, originY: 0.25 }, { duration: 1 })
        await animate("img.map-alamanda", { opacity: 1, x: 0 }, { duration: 0.8 })
        await animate("img.map-palm-tree-path", { opacity: 1 }, { duration: 1 })
        await animate("img.map-reception", { opacity: 1, scale: 1, originX: 0.28, originY: 0.25 }, { duration: 1 })
        await animate("img.map-airplane", { opacity: 1, x: 0 }, { duration: 1 })
        await animate("img.map-car-ride", { opacity: 1, scaleY: 1 }, { duration: 1 }) 
      }
      startAnimation()
    }
  }, [animate, isInView])

  useEffect(() => {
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

useEffect(()=> {
  if (orientation == 'landscape'){setOrientationClass('ml-auto mr-2 h-[115svh]')}
  if (orientation == 'portrait'){setOrientationClass('mx-auto h-screen')}
}, [orientation])

  return (
    <div ref={scope} id='map' className={`backface-hidden translate-x-0 will-change-transform will-change-capacity -mb-15 text-center relative mx-auto ${orientation=='landscape' && 'grid grid-cols-2 gap-4 max-w-[1280px]'}`}>
      {
        orientation == 'landscape' &&
        <div className="flex h-[50%] flex-col px-10 text-center  justify-end -mt-10">
          {content.eventDetails.split("\n").map((line, idx) => (
          <motion.p key={idx}
            className="text-sky-700 text-base font-serif  text-balance mb-2"
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay:0.3+idx }}
          >{line}</motion.p>
        ))}
        </div>
      }
      <div>
        <img
          ref={ref}
          className={`${orientationClass} w-auto mix-blend-multiply`}
          src='/wedding-invitation/map.png' 
        />
        <AnimatePresence>
        {
          !isLoading && (
            <>
            <motion.img 
              className={`map-title ${orientationClass} w-auto absolute mix-blend-multiply inset-0`}
              src='/wedding-invitation/map-title.png'
              initial={{ opacity: 0 }}
              // whileInView={{ opacity: 1 }}
              // exit={{ opacity: 0 }}
              // transition={{ duration: 1, delay:0.2}}
              // viewport={{ once: false, amount: 0.3 }} 
            />
            <motion.img 
              className={`map-compass ${orientationClass} w-auto absolute inset-0`}
              src='/wedding-invitation/map-compass.png'
              initial={{ opacity: 0, scale:0, originX: 0.2, originY:0.7}}
              // whileInView={{ opacity: 1, scale:1, originX: 0.2, originY:0.7}}
              // exit={{ opacity: 0, scale:0, originX: 0.2, originY:0.7}}
              // transition={{ duration: 0.8, delay:0.8 }}
              // viewport={{ once: false, amount: 0.3 }} 
            /> 

            <motion.img 
              className={`map-great-barrier-reef ${orientationClass} w-auto absolute inset-0 mix-blend-luminosity`}
              src='/wedding-invitation/map-great-barrier-reef.png'
              // animate={{ y: [0, -10, -18, -8, 0], x: [0, -8, -10, -6, 0]}}   // floating
              // transition={{
              //   duration: 8 ,
              //   delay:0.2,
              //   repeatType: "loop",
              //   repeat: Infinity,  // loop forever
              //   ease: "easeInOut"
              // }}
              // viewport={{ once: false, amount: 0.3 }} 
            />  
            <motion.img 
              className={`map-cairns-city ${orientationClass} w-auto absolute inset-0`}
              src='/wedding-invitation/map-cairns-city.png'
              // animate={{ y: [0, -2, -8, -4, 0], x: [0, -3, -6, -2, 0]}}   // floating  
              // transition={{ duration: 4 ,
              //   repeatType: "loop",
              //   repeat: Infinity,  // loop forever
              //   ease: "easeInOut"
              //  }}
              // viewport={{ once: false, amount: 0.3 }} 
            /> 
            <motion.img 
              className={`map-kuranda ${orientationClass} w-auto  absolute inset-0`}
              src='/wedding-invitation/map-kuranda.png'
              initial={{ opacity: 0 }}
              // whileInView={{ opacity: 1 }}
              // exit={{ opacity: 0 }}
              // transition={{ duration: 1, delay:2 }}
              // viewport={{ once: false, amount: 0.3 }} 
            /> 
            <motion.img 
              className={`map-palm-cove ${orientationClass} w-auto  absolute inset-0`}
              src='/wedding-invitation/map-palm-cove.png'
              // animate={{ y: [-1, 1, 3, 2, -1], x: [-1, 2, 4, 1, -1]}}   // floating  
              // transition={{ duration: 4 ,
              //   repeatType: "loop",
              //   repeat: Infinity,  // loop forever
              //   ease: "easeInOut"
              //  }} 
            />
            <motion.img 
              className={`map-chapel ${orientationClass} w-auto  absolute inset-0`}
              src='/wedding-invitation/map-chapel.png'
              initial={{ opacity: 0 }}
              // whileInView={{ opacity: 1 }}
              // exit={{ opacity: 0 }}
              // transition={{ duration: 1, delay:3  }}
              // viewport={{ once: false, amount: 0.3 }} 
            />  
            
            <motion.img 
              className={`map-ceremony ${orientationClass} w-auto  absolute inset-0`}
              src='/wedding-invitation/map-ceremony.png'
              initial={{ opacity: 0 , scale:0,originX: 0.3, originY:0.28}}
              // whileInView={{ opacity: 1, scale: 1, originX: 0.28, originY:0.25}}
              // exit={{ opacity: 0, scale: 0, originX: 0.28, originY:0.25}}
              // transition={{ duration: 1 , delay:8}}
              // viewport={{ once: false, amount: 0.3 }} 
            /> 
            <motion.img 
              className={`map-alamanda ${orientationClass} w-auto  absolute inset-0`}
              src='/wedding-invitation/map-alamanda.png'
              initial={{ opacity: 0, x:40 }}
              // whileInView={{ opacity: 1, x:0 }}
              // exit={{ opacity: 0 , x:40}}
              // transition={{ duration: 0.8 , delay:4.5}}
              // viewport={{ once: false, amount: 0.3 }} 
            />  
            <motion.img 
              className={`map-palm-tree-path ${orientationClass} w-auto  absolute mix-blend-multiply inset-0`}
              src='/wedding-invitation/map-palm-tree-path.png'
              initial={{ opacity: 0 }}
              // whileInView={{ opacity: 1 }}
              // exit={{ opacity: 0 }}
              // transition={{ duration: 1 , delay:5.3 }}
              // viewport={{ once: false, amount: 0.3 }} 
            />  
            <motion.img 
              className={`map-reception ${orientationClass} w-auto  absolute mix-blend-multiply inset-0`}
              src='/wedding-invitation/map-reception.png'
              initial={{ opacity: 0 , scale:0,originX: 0.28, originY:0.25}}
              // whileInView={{ opacity: 1, scale: 1, originX: 0.28, originY:0.25}}
              // exit={{ opacity: 0, scale: 0, originX: 0.28, originY:0.25}}
              // transition={{ duration: 1, delay:8.8 }}
              // viewport={{ once: false, amount: 0.3 }} 
            />
            <motion.img 
              className={`map-car-ride ${orientationClass} w-auto absolute inset-0`}
              src='/wedding-invitation/map-car-ride.png'
              initial={{ opacity: 0 , scaleY:0.3 }}
              // whileInView={{ opacity: 1 , scaleY:1}}
              // exit={{ opacity: 0, scaleY:0.3 }}
              // transition={{ duration: 1 , delay:7}}
              // viewport={{ once: false, amount: 0.3 }} 
            />  
            <motion.img 
              className={`map-airplane ${orientationClass} w-auto absolute inset-0`}
              src='/wedding-invitation/map-airplane.png'
              initial={{ opacity: 0, x:-50 }}
              // whileInView={{ opacity: 1, x:0 }}
              // exit={{ opacity: 0, x:-50 }}
              // transition={{ duration: 1 , delay:6.5}}
              // viewport={{ once: false, amount: 0.3 }} 
            />  
            </>
          )
        }
        </AnimatePresence>
      </div>
    </div>
  )
};

export default MapTab;
