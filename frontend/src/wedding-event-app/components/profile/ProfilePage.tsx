import { useState } from "react";
import { LogOut } from "lucide-react";
import UserIDLoginForm from "../common/UserIDLoginForm";
import useCurrentUser from "../../hooks/useCurrentUser";
import LoadingState from "../../../shared/wedding/components/LoadingState";
import { UserProfile, UserSummary } from "../../utils/users";
import { verifyUserId } from "../../utils/currentUser";
import DemoModeCard from "../../../shared/wedding/demo/components/DemoModeCard";

// Gradient border wrapped around the signed-in user's circle to set it apart
// from the related-users list below it.
const RING_GRADIENT = "linear-gradient(-45deg, #63b9fb, #6ef2fb, #fbf35c, #f8b94c)";

// Own name/avatar + related users' names/avatars, sourced from GET /users single mode
// for the signed-in userId. Clicking a related user switches the active login to them.
const SocialProfileCard: React.FC<{
  user: UserProfile;
  onSelectRelated: (related: UserSummary) => void;
  onLogout: () => void;
  switchingUserId: string | null;
}> = ({ user, onSelectRelated, onLogout, switchingUserId }) => {
  return (
    <div className="flex flex-col items-center">
      <div
        className="inline-flex aspect-square rounded-full p-[3px]"
        style={{ backgroundImage: RING_GRADIENT }}
      >
        <div className="aspect-square w-fit min-w-36 rounded-full bg-white/90 shadow-sm p-4 text-center flex flex-col items-center justify-center">
          <img
            src={user.avatarUrl || "/wedding-event-app/user-pics/default.png"}
            alt={user.name}
            className="w-20 h-20 rounded-full object-cover mx-auto shrink-0"
          />
          <p className="text-base font-semibold text-sky-700 mt-1 whitespace-nowrap px-1">{user.name}</p>
        </div>
      </div>

      <p className="mt-4 text-sm text-sky-600 mt-1 whitespace-nowrap px-1">click to switch profile</p>
      <div className="flex justify-center flex-wrap gap-3 mt-3">
        {user.relatedUsers.map((related) => (
          <button
            key={related.id}
            type="button"
            onClick={() => onSelectRelated(related)}
            disabled={switchingUserId !== null}
            className="aspect-square w-fit min-w-30 rounded-full bg-white/70 shadow-sm p-4 text-center flex flex-col items-center justify-center hover:bg-white/90 transition disabled:opacity-60 disabled:cursor-wait"
          >
            <img
              src={related.avatarUrl || "/wedding-event-app/user-pics/default.png"}
              alt={related.name}
              className="w-16 h-16 rounded-full object-cover mx-auto shrink-0"
            />
            <p className="text-xs text-gray-500 mt-1 px-1 whitespace-nowrap">
              {switchingUserId === related.id ? "Switching..." : related.name}
            </p>
          </button>
        ))}
      </div>
      <button
          type="button"
          onClick={onLogout}
          disabled={switchingUserId !== null}
          className="aspect-square mt-3 w-fit min-w-30 rounded-full bg-white/70 shadow-sm p-4 text-center flex flex-col items-center justify-center hover:bg-rose-50 transition disabled:opacity-60 disabled:cursor-wait"
        >
          <div className="m-2 w-12 h-12 rounded-full bg-rose-100 flex items-center justify-center mx-auto shrink-0">
            <LogOut className="w-7 h-7 text-rose-600" />
          </div>
          <p className="text-xs text-gray-500 mt-1 px-1 whitespace-nowrap">Log out</p>
        </button>
    </div>
  );
};

const ProfilePage: React.FC = () => {
  const { user, loading, login, logout } = useCurrentUser();
  const [switchingUserId, setSwitchingUserId] = useState<string | null>(null);
  const [switchError, setSwitchError] = useState("");

  const handleSelectRelated = async (related: UserSummary) => {
    setSwitchError("");
    setSwitchingUserId(related.id);
    try {
      const profile = await verifyUserId(related.id);
      if (profile) {
        login(profile);
      } else {
        setSwitchError(`Could not switch to ${related.name}.`);
      }
    } catch {
      setSwitchError(`Could not switch to ${related.name}.`);
    } finally {
      setSwitchingUserId(null);
    }
  };

  if (loading) {
    return <div className="pt-40 text-center"><LoadingState isColored /></div>;
  }

  if (!user) {
    return (
      <>
        <UserIDLoginForm
          title="My Profile"
          label="Sign in with your user id to see your profile."
          onSuccess={login}
        />
        <DemoModeCard />
      </>
    );
  }

  return (
    <div className="pt-16 px-4">
      <SocialProfileCard user={user} onSelectRelated={handleSelectRelated} onLogout={logout} switchingUserId={switchingUserId} />
      {switchError && <p className="text-xs text-rose-600 text-center mt-3">{switchError}</p>}
      <DemoModeCard />
    </div>
  );
};

export default ProfilePage;
