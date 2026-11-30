import { motion } from "motion/react";
import { RefObject, useCallback, useImperativeHandle, useRef, useState } from "react";

export interface IAnimationHandler {
  resetAnimation: () => void
  startAnimation: () => void
};

type HiHandWrittingProps = {
  ref: RefObject<SVGElement & IAnimationHandler | null>;
}

const HiHandWritting: React.FC<HiHandWrittingProps> = ({ref}) => {

  const svgRef = useRef(null)
  // const isInView = useInView(svgRef, { amount: "all" })
  const [strokeDashArray, setStrokeDashArray] = useState(0);

  // workaround to make safari happy
  const increaseStrokeDashArray = useCallback((currentValue: number) => {
    setTimeout(() => {
      const newCurrentValue = currentValue + 0.005
      setStrokeDashArray(newCurrentValue)
      if (currentValue < 1) {
        increaseStrokeDashArray(newCurrentValue)
      }
    }, 10)
  }, [setStrokeDashArray])

  useImperativeHandle<object, object>(ref, () => ({
    resetAnimation: () => {
      setStrokeDashArray(0)
    },
    startAnimation: () => {
      increaseStrokeDashArray(strokeDashArray)
    },
    ...ref.current
  }), [increaseStrokeDashArray, ref, strokeDashArray])

  return (
    <svg ref={svgRef} id="Layer_1" data-name="Layer 1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400.91 297.55" 
      className="w-[80px] h-auto block mx-auto"
      preserveAspectRatio="xMidYMid meet"><defs></defs>
      <motion.path
        fill="transparent"
        stroke="black"
        strokeWidth="4%" 
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1}
        viewport={{ once: true, amount: 0.1 }}
        strokeDasharray={`${strokeDashArray}, 1`}
        className="stroke-[#e6c212]"
        d="M74.27,325.55c20.29,7.89,42.93-2.87,60.53-15.68,48.65-35.38,82.53-87.12,113.28-138.81,6.85-11.51,13.77-23.61,14.75-37,.56-7.78-1.83-16.84-8.95-20-4.95-2.22-10.86-.9-15.57,1.8-8,4.58-13.32,12.59-18,20.52a302,302,0,0,0-33.72,83.91c-14.63,62-9.28,127-17.36,190.19,16.77-47.48,36-96.7,74-129.66,2-1.77,4.24-3.54,6.87-4.16,5.11-1.21,10.36,2.42,12.82,7.06s2.81,10.07,3.2,15.3a411.58,411.58,0,0,0,11,68.45c2.73,11,6.72,22.89,16.55,28.46,13.41,7.61,30.56-.69,41.21-11.84,21.47-22.48,29.47-55.51,51.84-77.1-2.1,16.81-4.16,34.13.27,50.49s17,31.69,33.79,34.06c10.95,1.54,22.09-2.61,31.08-9s16.19-15,23.29-23.5"
        transform="translate(-74.27 -112.93)"/>
      <motion.path
        fill="transparent"
        stroke="black"
        strokeWidth="4%" 
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1}
        viewport={{ once: true, amount: 0.1 }}
        strokeDasharray={`${strokeDashArray}, 1`}
        className="stroke-[#e67112]"
        d="M387.2,266.37a117.3,117.3,0,0,1-17.07-26c-3.6-7.46-6.29-16.68-1.85-23.68,3.41-5.37,10.2-7.73,16.56-7.8,2.25,0,4.69.28,6.27,1.88,2.08,2.1,1.8,5.51,1.38,8.44L391,230c2.3-3.6,4.73-7.33,8.43-9.46s9.05-2.05,11.64,1.34a9.85,9.85,0,0,1,1.75,5.1c.75,7.92-3.64,15.43-8.8,21.49s-11.27,11.42-15.19,18.34"
        transform="translate(-74.27 -112.93)"/>
    </svg>
  );
};

export default HiHandWritting;