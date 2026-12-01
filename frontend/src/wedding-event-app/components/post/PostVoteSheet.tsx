import { X } from "lucide-react";
import { createPortal } from "react-dom";
import PrizeVotePicker from "../prizes/PrizeVotePicker";

interface PostVoteSheetProps {
  photoPostId: string;
  callerUserID: string;
  isVisible: boolean;
  onClose: () => void;
  onVoteChanged?: () => void;
  onNominatedChange: (nominated: boolean) => void;
}

// The "Nominate this photo" bottom sheet.
const PostVoteSheet: React.FC<PostVoteSheetProps> = ({
  photoPostId,
  callerUserID,
  isVisible,
  onClose,
  onVoteChanged,
  onNominatedChange
}) =>
  createPortal(
    <div
      className={`fixed inset-0 z-[9999] flex items-end justify-center transition-colors duration-[250ms] ease-out sm:items-center ${
        isVisible ? "bg-black/20" : "bg-transparent"
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="vote-sheet-title"
      onClick={onClose}
    >
      <div
        className={`w-full rounded-t-2xl bg-white font-['Outfit'] text-gray-600 shadow-[0_-12px_40px_rgba(87,83,78,0.22)] transition-transform duration-[250ms] ease-out sm:mb-4 sm:max-w-sm sm:rounded-2xl ${
          isVisible ? "translate-y-0" : "translate-y-full"
        }`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-2 flex items-center justify-between gap-4 px-5 pt-5">
          <h3 id="vote-sheet-title" className="font-medium text-gray-600">
            Nominate this photo
          </h3>
          <button type="button" onClick={onClose} aria-label="Close">
            <X size={22} />
          </button>
        </div>
        <div className="max-h-[55vh] overflow-y-auto px-4 pb-5">
          <PrizeVotePicker
            photoPostId={photoPostId}
            callerUserID={callerUserID}
            onVoteChanged={onVoteChanged}
            onNominatedChange={onNominatedChange}
          />
        </div>
      </div>
    </div>,
    document.body
  );

export default PostVoteSheet;
