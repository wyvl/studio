import React from "react";
import {
  motion,
} from "motion/react";

interface WavyTextProps {
  text: string;
  className?: string;
}

const WavyText: React.FC<WavyTextProps> = ({text, className = "",}) => {
  return (
    <div className={`inline-flex space-x-1 font-bold vibur-regular transition duration-500 ease-in-out ${className}`}>
      {text.split("").map((char, i) => (
        <motion.span
          key={i}
          animate={{
            y: [0, -10, 0], // move up then back down
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            delay: i * 0.1, // stagger each letter for wave effect
            ease: "easeInOut",
          }}
        >
          {char}
        </motion.span>
      ))}
    </div>
  );
};

export default WavyText;
