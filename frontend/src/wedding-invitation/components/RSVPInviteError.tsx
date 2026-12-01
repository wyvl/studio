import { clearInviteCode } from "../utils/inviteCode";

// Replaces the RSVP card when the invite code in the URL doesn't resolve.
const RSVPInviteError: React.FC<{ message: string }> = ({ message }) => (
  <div className="flex min-h-[calc(100dvh-3rem)] flex-col items-center justify-center rounded-2xl border border-red-100 bg-white/80 p-6 text-center shadow-sm backdrop-blur-sm sm:min-h-[calc(100dvh-4rem)] md:p-8 lg:min-h-[calc(100dvh-5rem)]">
    <p className="mb-3 text-sm uppercase tracking-[0.2em] text-red-500">RSVP unavailable</p>
    <h2 className="mb-3 text-3xl font-light tracking-wide text-stone-700 md:text-4xl">Invite code not found</h2>
    <p className="max-w-xl text-stone-500">{message}</p>
    <button
      type="button"
      onClick={clearInviteCode}
      className="mt-8 rounded-lg bg-stone-500 px-6 py-2.5 text-white hover:bg-stone-600 disabled:cursor-not-allowed disabled:opacity-60"
    >
      Try another invite code
    </button>
  </div>
);

export default RSVPInviteError;
