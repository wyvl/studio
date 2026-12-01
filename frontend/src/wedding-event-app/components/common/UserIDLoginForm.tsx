import { useState } from "react";
import { verifyUserId } from "../../utils/currentUser";
import { UserProfile } from "../../utils/users";

interface UserIDLoginFormProps {
  onSuccess: (user: UserProfile) => void;
  isExternallySubmitting?: boolean;
  initialUserId?: string;
  title?: string;
  label?: string;
}

const UserIDLoginForm: React.FC<UserIDLoginFormProps> = ({ onSuccess, isExternallySubmitting = false, initialUserId = "", title, label }) => {
  const [userId, setUserIdInput] = useState(initialUserId);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isLocked = isSubmitting || isExternallySubmitting;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isLocked) {
      return;
    }

    const normalizedUserId = userId.trim();
    if (!normalizedUserId) {
      setError("Please enter your user id.");
      return;
    }

    setError("");
    setIsSubmitting(true);

    try {
      const user = await verifyUserId(normalizedUserId);

      if (!user) {
        setError("User id not found. Please check and try again.");
        setIsSubmitting(false);
        return;
      }

      onSuccess(user);
    } catch {
      setError("User id not found. Please check and try again.");
      setIsSubmitting(false);
    }
  };

  const handleClear = () => {
    setUserIdInput("");
    setError("");
  };

  return (
    <section className="w-full max-w-4xl mx-auto py-12 px-3 sm:px-4 lg:px-6 mb-24">
      <div
        className="backdrop-blur-sm rounded-2xl shadow-[0_8px_24px_rgba(0,0,0,0.2)] py-12 px-6 md:px-8 text-center"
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
          {title || "Sign In"}
        </h2>
        <p className="text-stone-400 text-lg mb-10">{label}</p>
        <p className="text-stone-500 text-sm -mt-6 mb-8">
          Demo mode: type <code className="font-mono font-semibold">demo</code> to sign in (or{" "}
          <code className="font-mono font-semibold">demo1</code> / <code className="font-mono font-semibold">demo2</code>)
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="userId" className="block noto-serif-tc-400 text-stone-400 font-medium mb-2">
              User ID
            </label>
            <input
              id="userId"
              type="text"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              disabled={isLocked}
              value={userId}
              onChange={(event) => setUserIdInput(event.target.value)}
              className="w-full font-serif text-stone-500 rounded-lg border border-stone-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-stone-200 disabled:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-60"
            />
            {error && <p className="text-xs font-serif text-rose-700 mt-2 text-center">{error}</p>}
          </div>

          <div className="flex flex-col md:flex-row md:justify-center gap-3">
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

export default UserIDLoginForm;
