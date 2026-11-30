import { useState } from "react";
import { setInviteCode } from "../utils/inviteCode";
import { fetchInvitationByInvite } from "../utils/invitation";

interface InviteCodeFormProps {
  onSuccess: (inviteCode: string) => void;
  isExternallySubmitting?: boolean;
  initialCode?: string;
  title?: string;
  label?: string;
}

const InviteCodeForm: React.FC<InviteCodeFormProps> = ({ onSuccess, isExternallySubmitting = false, initialCode = "", title, label }) => {
  const [inviteCode, setInviteCodeInput] = useState(initialCode);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isLocked = isSubmitting || isExternallySubmitting;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isLocked) {
      return;
    }

    const normalizedCode = inviteCode.trim();
    if (!normalizedCode) {
      setError("Please enter your invite code.");
      return;
    }

    setError("");
    setIsSubmitting(true);

    try {
      const guest = await fetchInvitationByInvite(normalizedCode);

      if (!guest) {
        setError("Code not found. Please check your code and try again.");
        setIsSubmitting(false);
        return;
      }

      setInviteCode(normalizedCode);
      onSuccess(normalizedCode);
    } catch {
      setError("Code not found. Please check your code and try again.");
      setIsSubmitting(false);
    }
  };

  const handleClear = () => {
    setInviteCodeInput("");
    setError("");
  };

  return (
    <section className="w-full max-w-4xl mx-auto py-12 px-3 sm:px-4 lg:px-6 mb-24">
      <div
        className="backdrop-blur-sm rounded-2xl shadow-[0_8px_24px_rgba(0,0,0,0.2)] py-12 px-6 md:px-8"
        style={{
          backgroundImage: "url('/shared/wedding/paper-texture2.jpg')",
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundBlendMode: 'overlay',
          backgroundColor: 'rgba(218, 238, 243, 0.94)',
        }}
      >
        <h2
          className={title ? "text-stone-400 text-3xl noto-serif-tc-400 mb-10  tracking-[5px]" : "text-stone-400 text-5xl tracking-[20px] noto-serif-tc-400 font-black mb-10  "}
          style={{ WebkitTextFillColor: 'transparent', WebkitTextStroke: '1px currentColor' }}
        >
          {title || "RSVP"}
        </h2>
        <p className="text-stone-400 text-lg mb-10">{label}</p>
        <p className="text-stone-500 text-sm -mt-6 mb-8">
          Demo mode: type <code className="font-mono font-semibold">demo</code> to open the invitation
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="inviteCode" className="block noto-serif-tc-400 text-stone-400 font-medium mb-2">
              Invite code
            </label>
            <input
              id="inviteCode"
              type="text"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              disabled={isLocked}
              value={inviteCode}
              onChange={(event) => setInviteCodeInput(event.target.value)}
              className="w-full font-serif text-stone-500 rounded-lg border border-stone-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-stone-200 disabled:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-60"
            />
            {error && <p className="text-xs font-serif text-rose-700 mt-2">{error}</p>}
          </div>

          <div className="flex flex-col md:flex-row md:justify-between gap-3">
            <button
              type="button"
              onClick={handleClear}
              disabled={isLocked}
              className="w-full md:w-auto font-serif rounded-lg border border-stone-300 px-4 py-2 text-stone-400 hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              CLEAR
            </button>
            <button
              type="submit"
              disabled={isLocked}
              className="w-full md:w-auto font-serif rounded-lg bg-stone-500 text-white px-4 py-2 hover:bg-stone-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLocked ? "Checking..." : "SUBMIT"}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
};

export default InviteCodeForm;
