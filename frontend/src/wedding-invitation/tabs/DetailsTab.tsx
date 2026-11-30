import { useCallback, useEffect, useState } from "react";
import {  motion, AnimatePresence, useAnimate, inView  } from "motion/react";

interface DetailsTabProps {
  orientation: string
}

const IMAGE_URLS = [
  "/wedding-invitation/theme.png",
  "/wedding-invitation/outfit-1.png",
  "/wedding-invitation/outfit-2.png",
  "/wedding-invitation/outfit-3.png",
  "/wedding-invitation/outfit-4.png",
];

const DetailsTab: React.FC<DetailsTabProps> = ({orientation }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [ref, animate] = useAnimate()
  const [isSection1InView, setIsSection1InView] = useState(false);
  const [hasSection1Completed, setHasSection1Completed] = useState(false);
  const measureSection1Ref = useCallback((node: HTMLHeadingElement | null) => {
    if (node) {
      inView(node, () => { setIsSection1InView(true) }, { amount: 0.8 });
    }
  }, []);

  const [isSection2InView, setIsSection2InView] = useState(false);
  const measureSection2Ref = useCallback((node: HTMLHeadingElement | null) => {
    if (node) {
      inView(node, () => { setIsSection2InView(true) }, { amount: 0.5 });
    }
  }, []);

  useEffect(() => {
    if (isSection1InView) {
      const startAnimation = async () => {
        await animate("div.heading", { opacity: 1, y: 0 }, { duration: 0.8 })
        await animate("div.descriiption", { opacity: 1, y: 0 }, { duration: 0.8 })
        await animate("div.dresscode", { opacity: 1, y: 0 }, { duration: 0.8 })
        await animate("img.theme", { opacity: 1 }, { duration: 1 })
        await animate("div.dressCodeDescription", { opacity: 1, y: 0 }, { duration: 0.8 })
        await animate("div.dressCodeDescription2", { opacity: 1, y: 0 }, { duration: 0.8 })
        await animate("img.outfit-1", { opacity: 1 }, { duration: 0.6 })
        await animate("img.outfit-2", { opacity: 1 }, { duration: 0.6 })
        await animate("img.outfit-3", { opacity: 1 }, { duration: 0.6 })
        await animate("img.outfit-4", { opacity: 1 }, { duration: 0.6 })
        setHasSection1Completed(true);
      }
      startAnimation()
    }
  }, [animate, isSection1InView])

  useEffect(() => {
    if (isSection2InView && hasSection1Completed) {
      const startAnimation = async () => {
        await animate("div.tips", { opacity: 1, y: 0 }, { duration: 0.4 })
        await animate("div.tipsDescription", { opacity: 1, y: 0 }, { duration: 0.4 })

        await new Promise(resolve => setTimeout(resolve, 1000));

        await animate("div.gift", { opacity: 1, y: 0 }, { duration: 0.4 })
        await animate("div.giftDescription", { opacity: 1, y: 0 }, { duration: 0.4 })

        await new Promise(resolve => setTimeout(resolve, 1000));

        await animate("div.stay", { opacity: 1, y: 0 }, { duration: 0.4 })
        await animate("div.stayDescription", { opacity: 1, y: 0 }, { duration: 0.4 })

        await new Promise(resolve => setTimeout(resolve, 1000));

        await animate("div.transit", { opacity: 1, y: 0 }, { duration: 0.4 })
        await animate("div.transitDescription", { opacity: 1, y: 0 }, { duration: 0.4 })

        await new Promise(resolve => setTimeout(resolve, 1000));

        await animate("div.afterWedding", { opacity: 1, y: 0 }, { duration: 0.4 })
        await animate("div.afterWeddingDescription", { opacity: 1, y: 0 }, { duration: 0.4 })
      }
      startAnimation()
    }
  }, [animate, hasSection1Completed, isSection2InView])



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

  return (
    <div ref={ref} id='details' className='w-screen text-center relative'>
      <AnimatePresence>
        {
          !isLoading && (
            <div className={`px-2 ${orientation=='landscape' ? 'mt-10 pb-10' : 'mt-2 pb-8'}`}>
              <div ref={measureSection1Ref}>
                <motion.div
                  className="heading text-blue-400 text-4xl sacramento-regular my-3 text-balance"
                  initial={{ opacity: 0, y: 10 }}
                  // whileInView={{ opacity: 1, y: 0 }}
                  // transition={{ duration: 0.4, delay:1 }}
                  // viewport={{ once: true, amount: 0.3 }}
                  key="heading"
                >🌴💍 Let’s Celebrate in Paradise! 🎉✨</motion.div>
                <motion.div
                  className="descriiption text-sky-700 text-[10px] font-serif text-balance"
                  initial={{ opacity: 0, y: 10 }}
                  // whileInView={{ opacity: 1, y: 0 }}
                  // transition={{ duration: 0.4, delay:1.5 }}
                  // viewport={{ once: true, amount: 0.3 }}
                  key="descriiption"
                >We can’t wait to celebrate our special day with you in beautiful Palm Cove! Here are a few details to help you get ready for the wedding.</motion.div>
                <motion.div
                  className="dresscode text-sky-700 text-2xl sacramento-regular pt-2 mt-3 text-balance"
                  initial={{ opacity: 0, y: 10 }}
                  // whileInView={{ opacity: 1, y: 0 }}
                  // transition={{ duration: 0.4 , delay:2}}
                  // viewport={{ once: true, amount: 0.3 }}
                  key="dressCode"
                >👗 Dress Code</motion.div>
                <motion.img 
                  className='theme w-full mix-blend-multiply -my-4 max-w-[500px] mx-auto'
                  src='/wedding-invitation/theme.png'
                  initial={{ opacity: 0 }}
                  // whileInView={{ opacity: 1 }}
                  // exit={{ opacity: 0 }}
                  // transition={{ duration: 0.5,  delay:2.5 }}
                  // viewport={{ once: true, amount: 0.3 }} 
                />
                <motion.div
                  className="dressCodeDescription text-sky-600 text-xs font-serif text-balance"
                  initial={{ opacity: 0, y: 10 }}
                  // whileInView={{ opacity: 1, y: 0 }}
                  // transition={{ duration: 0.4  , delay:2.5}}
                  // viewport={{ once: true, amount: 0.3 }}
                  key="dressCodeDescription"
                >
                  <p>Our theme colour is light blue 🩵, but if that’s tricky, light beige or white will do just fine.</p>
                  <p>Style? Imagine “beach semi-formal meets cocktail hour 🍸” — relaxed, comfy, and ready to dance under palm trees!💃</p>

                </motion.div>
                <motion.div
                  className="dressCodeDescription2 text-sky-600 text-xs font-serif text-balance max-w-[800px] mx-auto"
                  initial={{ opacity: 0, y: 10 }}
                  // whileInView={{ opacity: 1, y: 0 }}
                  // transition={{ duration: 0.4  , delay:3}}
                  // viewport={{ once: true, amount: 0.3 }}
                  key="dressCodeDescription2"
                >
                  <p className="text-[11px] pt-2 text-sky-500">👠 Shoe note: Please avoid high heels with thin/stiletto heels. Our reception will be under the palm trees 🌴 — not sandy, but the ground can be a little uneven. Safety first (and your feet will thank you!).</p>
                </motion.div>
                <div className={`flex flex-row items-center justify-between h-[30vh] max-w-[800px] mx-auto ${orientation=='landscape' ? 'mt-10' : ' -mt-10'}`}>
                  <div className='shrink'>
                    <motion.img 
                    className='outfit-1 w-full h-auto'
                      src='/wedding-invitation/outfit-1.png'
                      initial={{ opacity: 0 }}
                      // whileInView={{ opacity: 1 }}
                      // exit={{ opacity: 0 }}
                      // transition={{ duration: 0.3, delay:3}}
                      // viewport={{ once: true, amount: 0.3 }} 
                    />
                  </div>
                  <div className='shrink'>
                    <motion.img 
                      className='outfit-2 w-full h-auto'
                      src='/wedding-invitation/outfit-2.png'
                      initial={{ opacity: 0 }}
                      // whileInView={{ opacity: 1 }}
                      // exit={{ opacity: 0 }}
                      // transition={{ duration: 0.3, delay:3.2}}
                      // viewport={{ once: true, amount: 0.3 }} 
                    />
                  </div>
                  <div className='shrink'>
                    <motion.img 
                      className='outfit-3 w-full h-auto'
                      src='/wedding-invitation/outfit-3.png'
                      initial={{ opacity: 0 }}
                      // whileInView={{ opacity: 1 }}
                      // exit={{ opacity: 0 }}
                      // transition={{ duration: 0.3, delay:3.2}}
                      // viewport={{ once: true, amount: 0.3 }} 
                    />
                  </div>
                  <div className='shrink'>
                    <motion.img 
                      className='outfit-4 w-full h-auto'
                      src='/wedding-invitation/outfit-4.png'
                      initial={{ opacity: 0 }}
                      // whileInView={{ opacity: 1 }}
                      // exit={{ opacity: 0 }}
                      // transition={{ duration: 0.3, delay:3.2}}
                      // viewport={{ once: true, amount: 0.3 }} 
                    />
                  </div>
                </div>
              </div>
              <div ref={measureSection2Ref}>
                <motion.div
                  className="tips text-sky-700 text-2xl sacramento-regular pt-2 my-3 text-balance"
                  initial={{ opacity: 0, y: 10 }}
                  // whileInView={{ opacity: 1, y: 0 }}
                  // transition={{ duration: 0.4 , delay:4}}
                  // viewport={{ once: true, amount: 0.3 }}
                  key="tips"
                >☀️ Tropical Tips</motion.div>
                <motion.div
                  className="tipsDescription text-sky-600 text-xs font-serif text-balance"
                  initial={{ opacity: 0, y: 10 }}
                  // whileInView={{ opacity: 1, y: 0 }}
                  // transition={{ duration: 0.4  , delay:4.3}}
                  // viewport={{ once: true, amount: 0.3 }}
                  key="tipsDescription"
                >
                  <p>Sunscreen + Sunnies 🕶️ = your best friends</p>
                  <p>Cairns is usually 19°C-28°C — warm, tropical & perfect 🏝️</p>
                  <p>Our reception is outdoors, so a little insect spray might save you from being too sweet (to the mozzies 🦟)</p>
                </motion.div>

                <motion.div
                  className="gift text-sky-700 text-2xl sacramento-regular  pt-2 my-3 text-balance"
                  initial={{ opacity: 0, y: 10 }}
                  // whileInView={{ opacity: 1, y: 0 }}
                  // transition={{ duration: 0.4 , delay:5}}
                  // viewport={{ once: true, amount: 0.3 }}
                  key="gift"
                >🎁 Gifts</motion.div>
                <motion.div
                  className="giftDescription text-sky-600 text-xs font-serif text-balance"
                  initial={{ opacity: 0, y: 10 }}
                  // whileInView={{ opacity: 1, y: 0 }}
                  // transition={{ duration: 0.4  , delay:5.3}}
                  // viewport={{ once: true, amount: 0.3 }}
                  key="giftDescription"
                >
                  <p>Truly, the only gift we want is you celebrating with us ❤️</p>
                  <p>If you follow the dress code, the photos will be gorgeous — and those photos will be the best gift we could ask for 📸</p>
                </motion.div>

                <motion.div
                  className="stay text-sky-700 text-2xl sacramento-regular  pt-2 my-3 text-balance"
                  initial={{ opacity: 0, y: 10 }}
                  // whileInView={{ opacity: 1, y: 0 }}
                  // transition={{ duration: 0.4 , delay:6}}
                  // viewport={{ once: true, amount: 0.3 }}
                  key="stay"
                >🏝 Stay & Accommodation</motion.div>
                <motion.div
                  className="stayDescription text-sky-600 text-xs font-serif text-balance"
                  initial={{ opacity: 0, y: 10 }}
                  // whileInView={{ opacity: 1, y: 0 }}
                  // transition={{ duration: 0.4  , delay:6.3}}
                  // viewport={{ once: true, amount: 0.3  }}
                  key="stayDescription"
                >
                  <p>We’re saying “I do” at Alamanda Palm Cove by Lancemore.</p>
                  <p>We’ve got a special guest discount code for the hotel.</p>
                  <p>And don’t worry — Palm Cove has heaps of options nearby, from resorts to cozy stays.</p>
                </motion.div>

                <motion.div
                  className="transit text-sky-700 text-2xl sacramento-regular  pt-2 my-3 text-balance"
                  initial={{ opacity: 0, y: 10 }}
                  // whileInView={{ opacity: 1, y: 0 }}
                  // transition={{ duration: 0.4 , delay:7}}
                  // viewport={{ once: true, amount: 0.3  }}
                  key="transit"
                >🚐 Getting There</motion.div>
                <motion.div
                  className="transitDescription text-sky-600 text-xs font-serif text-balance"
                  initial={{ opacity: 0, y: 10 }}
                  // whileInView={{ opacity: 1, y: 0 }}
                  // transition={{ duration: 0.4  , delay:7.3}}
                  // viewport={{ once: true, amount: 0.3 }}
                  key="transitDescription"
                >
                  <p>We might organise a group transfer to the venue</p>
                  <p>If you’d like a ride, tick the box on the RSVP form so we can save you a seat!</p>
                </motion.div>

                <motion.div
                  className="afterWedding text-sky-700 text-2xl sacramento-regular  pt-2 my-3 text-balance"
                  initial={{ opacity: 0, y: 10 }}
                  // whileInView={{ opacity: 1, y: 0 }}
                  // transition={{ duration: 0.4 , delay:8}}
                  // viewport={{ once: true, amount: 0.3  }}
                  key="afterWedding"
                >🎉 After-Wedding Fun</motion.div>
                <motion.div
                  className="afterWeddingDescription text-sky-600 text-xs font-serif text-balance"
                  initial={{ opacity: 0, y: 10 }}
                  // whileInView={{ opacity: 1, y: 0 }}
                  // transition={{ duration: 0.4  , delay:8.3}}
                  // viewport={{ once: true, amount: 0.3 }}
                  key="afterWeddingDescription"
                >
                  <p>The party doesn’t have to end after the “I do’s”! We’re thinking of:</p>
                  <ul className="py-2 text-sky-500">
                    <li>🍴 Dinner together after the lunch reception</li>
                    <li>🐠 A Great Barrier Reef day trip </li>
                    <li>🌳 National Park River Rift </li>
                    <li>🎈 Maybe even a sunrise hot-air balloon ride </li>
                  </ul>
                  <p>Totally optional, totally your choice, and at your own expense.</p>
                  <p>If you’re keen, just let us know in the RSVP form so we can plan something fun!</p>
                </motion.div>
              </div>
            </div>
          )
        }
      </AnimatePresence>
      
    </div>
  );
};

export default DetailsTab;
