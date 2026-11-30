import { Plus, Heart } from "lucide-react";

interface HeaderProps {
  onAddPhoto: () => void;
  onOpenNotifications: () => void;
  unreadCount?: number;
  showAddPhoto?: boolean;
}

const Header: React.FC<HeaderProps> = ({
  onAddPhoto,
  onOpenNotifications,
  unreadCount = 0,
  showAddPhoto = true,
}) => {
  return (
    <div
      id="event-header"
      className="fixed w-full top-0 z-30 flex items-center justify-between px-4 pt-px pb-px border-b border-gray-100 bg-white/90 backdrop-blur-sm"
    >
      {showAddPhoto ? (
        <button type="button" onClick={onAddPhoto} aria-label="Add photo" className="text-gray-800 hover:opacity-70">
          <Plus size={20} />
        </button>
      ) : (
        <span aria-hidden="true" className="w-5" />
      )}
      <span className="pt-1 text-xl sacramento-regular tracking-wide text-gray-800">Demo &amp; Demo1</span>
      <button
        type="button"
        onClick={onOpenNotifications}
        aria-label={unreadCount > 0 ? "Notifications, unread" : "Notifications"}
        className="relative inline-flex text-gray-800 hover:opacity-70"
      >
        <Heart size={20} />
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-white"
          />
        )}
      </button>
    </div>
  );
};

export default Header;
