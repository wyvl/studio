import {
  motion,
  AnimatePresence,
} from "motion/react";

import LoadingState from '../shared/wedding/components/LoadingState';

interface LoadingPageProps {
  isLoading: boolean;
}

const LoadingPage: React.FC<LoadingPageProps> = ({isLoading = true}) => {
  return (
    <AnimatePresence>
      {
        isLoading && 
        <motion.div 
          exit={{ opacity: 0, scale:2 }}
          transition={{ duration: 0.8}}
          className='h-svh isloadingWrapper w-screen absolute'
        >
          <div className='flex items-center h-full'>
            <LoadingState/>
          </div>
        </motion.div>
      }
      </AnimatePresence>
  );
};

export default LoadingPage;
