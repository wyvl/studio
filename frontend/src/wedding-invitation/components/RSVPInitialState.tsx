import React from "react";

interface RSVPInitialStateProps {
  hasSubmittedRsvp: boolean;
  dueDateLabel: string;
  onViewRsvp: () => void;
  onRsvpNow: () => void;
  modeButtonClass: string;
}

const RSVPInitialState: React.FC<RSVPInitialStateProps> = ({
  hasSubmittedRsvp,
  dueDateLabel,
  onViewRsvp,
  onRsvpNow,
  modeButtonClass
}) => (
  <div className="flex min-h-full flex-1 flex-col p-6">
    {hasSubmittedRsvp ? (
      <div className="flex justify-end">
        <button
          type="button"
          onClick={onViewRsvp}
          className={modeButtonClass}
        >
          View RSVP
        </button>
      </div>
    ) : null}

    <div className="flex flex-1 flex-col items-center justify-center text-center">
      <h2
        className="text-stone-400 text-5xl tracking-[20px] noto-serif-tc-400 font-black mb-8"
        style={{ WebkitTextFillColor: 'transparent', WebkitTextStroke: '1px currentColor' }}
      >
        RSVP
      </h2>
      <h2 className="font-serif mb-3 text-2xl font-light tracking-wide text-stone-500 md:text-4xl">
        Please Reply By {dueDateLabel}
      </h2>
      <p className="mb-8 max-w-xl text-stone-500 font-serif">Feel free to RSVP now and change it later.</p>
      <div className="flex flex-col gap-3 sm:flex-row font-serif">
        <button
          type="button"
          onClick={onRsvpNow}
          className="rounded-lg bg-stone-500 px-6 py-2.5 text-white hover:bg-stone-600 disabled:cursor-not-allowed disabled:opacity-60"
        >
          RSVP NOW
        </button>
        {hasSubmittedRsvp ? (
          <button
            type="button"
            onClick={onViewRsvp}
            className={modeButtonClass}
          >
            Back to View
          </button>
        ) : null}
      </div>
    </div>
  </div>
);

export default RSVPInitialState;
