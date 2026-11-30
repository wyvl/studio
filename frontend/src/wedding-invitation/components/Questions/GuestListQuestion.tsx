import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { GuestInput, GuestType, QuestionBaseProps } from "./types";

interface GuestListQuestionProps extends QuestionBaseProps {
  guests: GuestInput[];
  guestNameErrors?: string[];
  onAddGuest: () => void;
  onRemoveGuest: (index: number) => void;
  onGuestChange: <K extends keyof GuestInput>(index: number, key: K, value: GuestInput[K]) => void;
}

const guestTypeOptions: { label: string; value: GuestType }[] = [
  { label: "Adult", value: "adult" },
  { label: "Teen", value: "teen" },
  { label: "Child", value: "child" },
  { label: "Infant", value: "infant" }
];

const guestTypeDetails: { title: string; value: GuestType; description: string }[] = [
  {
    title: "Adult",
    value: "adult",
    description: "3 course meal"
  },
  {
    title: "Teen",
    value: "teen",
    description: "Large kids meal (Guests aged 13 to 17)" 
  },
  {
    title: "Child",
    value: "child",
    description: "Kid meal (Guests under 12)"
  },
  {
    title: "Infant",
    value: "infant",
    description: "Attending who do not require any food or beverage"
  }
];

const GUEST_TYPE_SHEET_TRANSITION_MS = 250;

const GuestListQuestion: React.FC<GuestListQuestionProps> = ({
  label,
  guests,
  guestNameErrors = [],
  errorRef,
  onAddGuest,
  onRemoveGuest,
  onGuestChange
}) => {
  const [isGuestTypeModalMounted, setIsGuestTypeModalMounted] = useState(false);
  const [isGuestTypeModalVisible, setIsGuestTypeModalVisible] = useState(false);
  const [guestTypeModalIndex, setGuestTypeModalIndex] = useState<number | null>(null);
  const closeTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isGuestTypeModalMounted) {
      return;
    }

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isGuestTypeModalMounted]);

  useEffect(() => {
    return () => {
      if (closeTimeoutRef.current) {
        window.clearTimeout(closeTimeoutRef.current);
      }
    };
  }, []);

  const openGuestTypeModal = (index: number) => {
    if (closeTimeoutRef.current) {
      window.clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }

    setGuestTypeModalIndex(index);
    setIsGuestTypeModalMounted(true);
    window.requestAnimationFrame(() => {
      setIsGuestTypeModalVisible(true);
    });
  };

  const closeGuestTypeModal = () => {
    setIsGuestTypeModalVisible(false);
    closeTimeoutRef.current = window.setTimeout(() => {
      setIsGuestTypeModalMounted(false);
      setGuestTypeModalIndex(null);
      closeTimeoutRef.current = null;
    }, GUEST_TYPE_SHEET_TRANSITION_MS);
  };

  return (
    <div className="space-y-4">
      <h3 className="text-stone-600 font-medium">{label}</h3>

      {guests.map((guest, index) => (
        <div
          key={index}
          className="relative overflow-hidden rounded-lg bg-white/30 p-4 space-y-4 shadow-[0_18px_48px_rgba(87,83,78,0.14),inset_0_1px_0_rgba(255,255,255,0.55),inset_0_-1px_0_rgba(255,255,255,0.18)]"
        >
          <div className="flex items-center justify-between ">
            <p className="text-stone-400 font-medium">Guest {index + 1}</p>
            {guests.length > 1 ? (
              <button
                type="button"
                onClick={() => onRemoveGuest(index)}
                className="-mt-1 -mr-1 px-1.5 rounded-full border border-red-200"
              >
                <p className="-mt-1 text-xl text-rose-600">𐄂</p>
              </button>
            ) : null}
          </div>

          <div>
            <label className="block text-stone-600 text-sm font-medium mb-1">Guest name</label>
            <input
              type="text"
              required
              value={guest.name}
              onChange={(event) => onGuestChange(index, "name", event.target.value)}
              aria-invalid={guestNameErrors[index] ? true : undefined}
              className={`focus:outline-none focus:ring-2 focus:ring-stone-200 text-stone-800 w-full rounded-lg border px-3 py-2 focus:outline-none focus:ring-2 ${
                guestNameErrors[index]
                  ? "border-red-400 focus:ring-red-200"
                  : "border-gray-300 focus:ring-gray-400"
              }`}
            />
            {guestNameErrors[index] ? (
              <p
                ref={index === guestNameErrors.findIndex(Boolean) ? errorRef : undefined}
                tabIndex={-1}
                className="mt-2 text-sm text-rose-600"
              >
                {guestNameErrors[index]}
              </p>
            ) : null}
          </div>

          <fieldset className="space-y-2">
            <legend className="text-stone-600 text-sm font-medium">Guest type</legend>
            <div className="space-y-2">
              <label className="inline-flex items-center gap-2 text-stone-700">
                <input
                  type="radio"
                  name={`guest-type-${index}`}
                  value="adult"
                  checked={guest.type === "adult"}
                  onChange={() => onGuestChange(index, "type", "adult")}
                  className="accent-sky-600"
                />
                <p className="text-stone-800 text-sm">Adult</p>
              </label>

              <div className="flex items-center gap-5 justify-center">
                {guestTypeOptions
                  .filter((option) => option.value !== "adult")
                  .map((option) => (
                    <label
                      key={`${index}-${option.value}`}
                      className="inline-flex items-center gap-2 text-stone-700"
                    >
                      <input
                        type="radio"
                        name={`guest-type-${index}`}
                        value={option.value}
                        checked={guest.type === option.value}
                        onChange={() => onGuestChange(index, "type", option.value)}
                        className="accent-sky-600"
                      />
                      <p className="text-stone-800 text-sm">{option.label}</p>
                    </label>
                  ))}
              </div>
              <a
                href="#"
                onClick={(event) => {
                  event.preventDefault();
                  openGuestTypeModal(index);
                }}
                className="mb-2 block text-xs text-sky-400 underline"
              >
                Check the difference between guest types
              </a>
            </div>
          </fieldset>

          <div>
            <label className="block text-stone-800 text-sm mb-2">
              Any dietary requirements we should know about?
            </label>
            <input
              type="text"
              value={guest.dietaryRequirement}
              onChange={(event) => onGuestChange(index, "dietaryRequirement", event.target.value)}
              className="focus:outline-none focus:ring-2 focus:ring-stone-200 text-stone-800 w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gray-400"
            />
          </div>
        </div>
      ))}

      <button
        type="button"
        onClick={onAddGuest}
        className="w-full  text-stone-600 relative overflow-hidden rounded-lg bg-white/30 px-3 py-1.5 space-y-4 shadow-[0_18px_48px_rgba(87,83,78,0.14),inset_0_1px_0_rgba(255,255,255,0.55),inset_0_-1px_0_rgba(255,255,255,0.18)]"
      >
        Add Guest
      </button>

      {isGuestTypeModalMounted
        ? createPortal(
            <div
              className="fixed inset-0 z-[9999] flex items-end justify-center bg-transparent"
              role="dialog"
              aria-modal="true"
              aria-labelledby="guest-type-modal-title"
              onClick={closeGuestTypeModal}
            >
              <div
                className={`w-full backdrop-blur-xs rounded-t-2xl bg-white/10 p-5 pb-7 font-['Outfit'] text-stone-600 shadow-[0_-12px_40px_rgba(87,83,78,0.22)] transition-transform duration-[250ms] ease-out sm:mb-4 sm:max-w-sm sm:rounded-2xl sm:pb-5 ${
                  isGuestTypeModalVisible ? "translate-y-0" : "translate-y-full"
                }`}
                onClick={(event) => event.stopPropagation()}
              >
                <div className="mb-4 flex items-start justify-between gap-4">
                  <h3 id="guest-type-modal-title" className="font-medium text-stone-600">
                    Guest Type
                  </h3>
                  <button
                    type="button"
                    onClick={closeGuestTypeModal}
                    className="-mt-1 -mr-1 px-1.5 rounded-full border border-sky-200"
                    aria-label="Close guest type guide"
                  >
                    <p className="-mt-1.5 text-xl text-sky-600">𐄂</p>
                  </button>
                </div>

                <div className="space-y-3">
                  {guestTypeDetails.map((detail) => (
                    <button
                      key={detail.title}
                      type="button"
                      onClick={() => {
                        if (guestTypeModalIndex !== null) {
                          onGuestChange(guestTypeModalIndex, "type", detail.value);
                        }

                        closeGuestTypeModal();
                      }}
                      className={`flex gap-2 items-center justify-between w-full rounded-lg border p-3 text-left transition ${
                        guestTypeModalIndex !== null && guests[guestTypeModalIndex]?.type === detail.value
                          ? "border-sky-300 bg-sky-100/50"
                          : "border-stone-200 bg-white/60"
                      }`}
                    >
                      <p className="font-medium text-sm text-stone-800">{detail.title}</p>
                      <p className="mt-1 text-right text-sm leading-5 text-stone-600">{detail.description}</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>,
            document.body
          )
        : null}
    </div>
  );
};

export default GuestListQuestion;
