import {  motion, AnimatePresence} from "motion/react";
import { CirclePlay, CirclePause, Volume, Volume2 } from "lucide-react";

import ElasticSlider from './ElasticSlider';

interface MusicPlayerProps {
  volume: number,
  isPlaying: boolean,
  isMobile: boolean,
  showVolumeSetting: boolean,
  isInvitationVisible: boolean,
  isCoverVisible: boolean,
  audioRef: React.Ref<HTMLAudioElement> | undefined,
  handleVolumeChange: (value: number) => void,
  handlePauseButtonClicked: () => void,
  handlePlayButtonClicked: () => void,
  handlePlayButtonClickedForMobile: () => void,
}

const MusicPlayer: React.FC<MusicPlayerProps> = ({
  volume,
  isMobile,
  isPlaying,
  showVolumeSetting,
  isInvitationVisible,
  isCoverVisible,
  audioRef,
  handleVolumeChange,
  handlePlayButtonClicked,
  handlePlayButtonClickedForMobile,
  handlePauseButtonClicked
}) => {

  function onClickPlay(){
    if (isMobile){
      handlePlayButtonClickedForMobile()
    } else {
      handlePlayButtonClicked()
    }
  }

  return (
    <>
    <div className='fixed inset-0 z-100 pointer-events-none'>
      <AnimatePresence>
      {
        showVolumeSetting &&
        <motion.div
          initial={{ opacity: 0,  y: -10 }}
          animate={{ opacity: 1, y:0 }}
          exit={{ opacity: 0, y:-10}}
          transition={{ duration: 0.5}}
        >
          <div className="pointer-events-auto absolute w-full">
            <ElasticSlider
              leftIcon={ <Volume strokeWidth={1.25} />}
              rightIcon={<Volume2 strokeWidth={1.25} />}
              startingValue={0}
              defaultValue={volume}
              maxValue={100}
              isStepped
              stepSize={10}
              className="mx-auto text-blue-400"
              onChange={handleVolumeChange}
            />
          </div>
        </motion.div>
      }
      </AnimatePresence>
      <AnimatePresence>
      {
        (!showVolumeSetting && isMobile && isPlaying)&&
        <motion.div
          initial={{ opacity: 0,  x: -40 }}
          animate={{ opacity: 1, x:0 }}
          exit={{ opacity: 0, x: -40}}
          transition={{ duration: 0.5}}
        >
          <CirclePause strokeWidth={1.25} size={40} className={`pointer-events-auto m-2 absolute  ${isInvitationVisible || !isCoverVisible ? 'text-blue-200': 'text-white'}`} onClick={() =>handlePauseButtonClicked()}/>
        </motion.div>
      }
      </AnimatePresence>

      <AnimatePresence>
      {
        (!showVolumeSetting && !(isMobile && isPlaying)) &&
        <motion.div
          initial={{ opacity: 0,  x: -40 }}
          animate={{ opacity: 1, x:0 }}
          exit={{ opacity: 0, x: -40}}
          transition={{ duration: 0.5}}
        >
            <CirclePlay strokeWidth={1.25} size={40} className={`pointer-events-auto m-2 absolute  ${isInvitationVisible || !isCoverVisible ? 'text-blue-200': 'text-white'}`} onClick={onClickPlay}/>
        </motion.div>
      }
      </AnimatePresence>
    </div>

    <audio ref={audioRef} src="/wedding-invitation/song.mp3" loop />
  </>
  );
};

export default MusicPlayer;
