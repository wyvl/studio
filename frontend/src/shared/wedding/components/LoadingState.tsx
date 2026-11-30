import CircularText from './CircularText';

interface LoadingStateProps {
  isColored?: boolean;
}

const LoadingState: React.FC<LoadingStateProps> = ({ isColored = false }) => {

  return (
    <CircularText
        text="DEMO * DEMO1 * Wedding * "
        onHover="speedUp"
        spinDuration={10}
        className={
          isColored
            ? 'text-[#6ef2fb]'
            : 'text-white'
        }
      />
  );
};

export default LoadingState;
