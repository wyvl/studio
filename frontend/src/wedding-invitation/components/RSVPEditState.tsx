import React from "react";
import {
  BooleanQuestion,
  DateTimeQuestion,
  GuestListQuestion,
  SingleSelectQuestion,
  TextAreaQuestion,
  TextInputQuestion
} from "./Questions";
import type { GuestInput } from "./Questions";

type ActivityOption = {
  label: string;
  value: string;
  date?: string;
  price?: string | Record<string, string>;
  description?: string;
  link?: string;
};

interface RSVPEditStateProps {
  renderedSlide: string;
  slideTransitionClass: string;
  guestNameLabel: string | null;
  form: {
    attendanceStatus: boolean | null;
    email: string;
    phone: string;
    notes: string;
    hotelAddress: string;
    flightArrival: string;
    needsShuttle: boolean;
    joinAfterWeddingActivities: boolean | null;
    joinGroupDinner: boolean | null;
    selectedActivities: string[];
    guests: GuestInput[];
  };
  guestNameErrors: string[];
  errors: Record<string, string>;
  errorRefs: Record<string, React.RefObject<HTMLParagraphElement | null>>;
  isSubmitting: boolean;
  isFirstSlide: boolean;
  isLastSlide: boolean;
  currentSlide: string;
  submitMessage: { type: "success" | "error"; text: string } | null;
  hasSubmittedRsvp: boolean;
  secondsUntilViewMode: number;
  modeButtonClass: string;
  activityOptions: readonly ActivityOption[];
  onNotGuest: () => void;
  onAttendanceChange: (value: boolean) => void;
  onAfterWeddingChange: (value: boolean) => void;
  onGroupDinnerChange: (value: boolean) => void;
  onSelectedActivitiesChange: (value: string[]) => void;
  onGuestChange: <K extends keyof GuestInput>(index: number, key: K, value: GuestInput[K]) => void;
  onAddGuest: () => void;
  onRemoveGuest: (index: number) => void;
  onFormChange: <K extends keyof RSVPEditStateProps["form"]>(
    key: K,
    value: RSVPEditStateProps["form"][K]
  ) => void;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  onBack: () => void;
  onNext: () => void;
  onViewMode: () => void;
  onSubmitForm: () => void;
}

const RSVPEditState: React.FC<RSVPEditStateProps> = ({
  renderedSlide,
  slideTransitionClass,
  guestNameLabel,
  form,
  guestNameErrors,
  errors,
  errorRefs,
  isSubmitting,
  isFirstSlide,
  isLastSlide,
  currentSlide,
  submitMessage,
  hasSubmittedRsvp,
  secondsUntilViewMode,
  modeButtonClass,
  activityOptions,
  onNotGuest,
  onAttendanceChange,
  onAfterWeddingChange,
  onGroupDinnerChange,
  onSelectedActivitiesChange,
  onGuestChange,
  onAddGuest,
  onRemoveGuest,
  onFormChange,
  onSubmit,
  onBack,
  onNext,
  onViewMode,
  onSubmitForm
}) => {
  const toggleActivity = (activityValue: string) => {
    const nextSelectedActivities = form.selectedActivities.includes(activityValue)
      ? form.selectedActivities.filter((value) => value !== activityValue)
      : [...form.selectedActivities, activityValue];

    onSelectedActivitiesChange(nextSelectedActivities);
  };

  const renderActivityPrice = (price: ActivityOption["price"]) => {
    if (!price) {
      return null;
    }

    if (typeof price === "string") {
      return <p className="text-xs leading-5 text-stone-800">{price}</p>;
    }

    return (
      <div className="mt-1 text-xs leading-3.5 text-stone-800">
        {Object.entries(price).map(([guestType, guestPrice]) => (
          <p key={guestType}>
            <span className="capitalize">{guestType}</span>: {guestPrice}
          </p>
        ))}
      </div>
    );
  };

  const getActivityTitle = (label: string) => label.split("(")[0].trim();

  return (
  <>
    <div className="p-6">
      <div>
        <h2
            className="text-stone-400 text-4xl tracking-[20px] noto-serif-tc-400 font-black mb-2 ml-2"
            style={{ WebkitTextFillColor: 'transparent', WebkitTextStroke: '1px currentColor' }}
            >
            RSVP
        </h2>
        <p className="text-stone-500 noto-serif-tc">We&apos;re so excited to celebrate with you 🎉</p>
      </div>
    </div>

    <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col px-6 pb-6">
      <div
        key={renderedSlide}
        className={`flex min-h-0 flex-1 items-center justify-center py-6 transition-all duration-200 ease-out ${slideTransitionClass}`}
      >
        {renderedSlide === "attendance" && (
          <div className="w-full max-w-xl space-y-6 md:mx-auto">
            {guestNameLabel ? (
              <a
                href="#"
                onClick={(event) => {
                  event.preventDefault();
                  onNotGuest();
                }}
                className="mb-2 block text-sm text-sky-400 underline"
              >
                Opps! Not {guestNameLabel}?
              </a>
            ) : null}
            <SingleSelectQuestion
              label="Will you be joining us?"
              name="attendanceStatus"
              options={[
                { label: "Yes", value: true },
                { label: "No", value: false }
              ]}
              value={form.attendanceStatus}
              onChange={onAttendanceChange}
              error={errors.attendance}
              errorRef={errorRefs.attendance}
            />
          </div>
        )}

        {renderedSlide === "contact" && (
          <div className="w-full max-w-xl space-y-6 md:mx-auto">
            <TextInputQuestion
              id="email"
              label="Your email"
              type="email"
              required
              pattern="^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$"
              value={form.email}
              onChange={(value) => {
                onFormChange("email", value);
              }}
              error={errors.email}
              errorRef={errorRefs.email}
            />

            <TextInputQuestion
              id="phone"
              label="Best phone number to reach you"
              value={form.phone}
              onChange={(value) => onFormChange("phone", value)}
            />
          </div>
        )}

        {renderedSlide === "guests" && (
          <div className="w-full max-w-xl space-y-6 md:mx-auto">
            <GuestListQuestion
              label="Guest details"
              guests={form.guests}
              guestNameErrors={guestNameErrors}
              onAddGuest={onAddGuest}
              onRemoveGuest={onRemoveGuest}
              onGuestChange={onGuestChange}
              errorRef={errorRefs.guestDetails}
            />
            {errors.guestDetails ? (
              <p ref={errorRefs.guestDetails} tabIndex={-1} className="text-sm text-rose-600">
                {errors.guestDetails}
              </p>
            ) : null}
          </div>
        )}

        {renderedSlide === "travel" && (
          <div className="w-full max-w-xl space-y-6 md:mx-auto">
            <DateTimeQuestion
              id="flightArrival"
              label="When does your flight arrive?"
              hint="(Carins Local Time)"
              value={form.flightArrival}
              onChange={(value) => onFormChange("flightArrival", value)}
            />

            <TextInputQuestion
              id="hotelAddress"
              label="Where are you staying while in Cairns?"
              value={form.hotelAddress}
              onChange={(value) => onFormChange("hotelAddress", value)}
            />

            <BooleanQuestion
              label="Would you like a shuttle?"
              hint="(Pick up at Eclipse Apartment, 112-118 Sheridan St, Cairns @ 8:40 am)"
              name="needsShuttle"
              value={form.needsShuttle}
              onChange={(value) => onFormChange("needsShuttle", value)}
            />
          </div>
        )}

        {renderedSlide === "afterWedding" && (
          <div className="w-full max-w-xl space-y-6 md:mx-auto">
            <SingleSelectQuestion
              label="Do you want to join our after wedding activities or dinner?"
              name="joinAfterWeddingActivities"
              options={[
                { label: "Yes", value: true },
                { label: "No", value: false }
              ]}
              value={form.joinAfterWeddingActivities}
              onChange={onAfterWeddingChange}
              error={errors.afterWedding}
              errorRef={errorRefs.afterWedding}
            />
          </div>
        )}

        {renderedSlide === "activities" && (
          <div className="w-full max-w-2xl space-y-6 md:mx-auto">
            <SingleSelectQuestion
              label="Do you want to join us for the group dinner after the wedding?"
              hint="(approx. $55 per person with seafood platter)"
              name="joinGroupDinner"
              options={[
                { label: "Yes", value: true },
                { label: "No", value: false }
              ]}
              value={form.joinGroupDinner}
              onChange={onGroupDinnerChange}
              error={errors.groupDinner}
              errorRef={errorRefs.groupDinner}
            />

            <fieldset className="space-y-3">
              <legend className="block text-stone-600 font-medium mb-2">
                Which activities below are you interested to join us?
              </legend>
              <div className="space-y-3">
                {activityOptions.map((option) => {
                  const isSelected = form.selectedActivities.includes(option.value);

                  return (
                    <div
                      key={option.value}
                      role="button"
                      tabIndex={0}
                      onClick={() => toggleActivity(option.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          toggleActivity(option.value);
                        }
                      }}
                      className={`w-full rounded-lg border p-3 text-left transition ${
                        isSelected
                          ? "border-sky-300 bg-sky-100/50"
                          : "border-stone-200 bg-white/60"
                      }`}
                    >
                      <div className="flex items-start gap-3">

                        <div className="min-w-0 flex-1">
                          <div className="flex gap-2">
                            <span
                              className={`mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                isSelected ? "border-sky-500 bg-sky-400" : "border-stone-300 bg-white"
                              }`}
                              aria-hidden="true"
                            >
                              {isSelected ? <span className="h-1.5 w-1.5 rounded-sm bg-white" /> : null}
                            </span>
                            <p className="font-medium text-stone-800">{getActivityTitle(option.label)}</p>
                          </div>

                          {option.date ? (
                            <p className="text-xs leading-5 text-stone-400">{option.date}</p>
                          ) : null}
                          {renderActivityPrice(option.price)}
                          {option.description ? (
                            <p className="mt-2 text-xs leading-3.5 text-stone-500">{option.description}</p>
                          ) : null}
                          {option.link ? (
                            <a
                              href={option.link}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(event) => event.stopPropagation()}
                              onKeyDown={(event) => event.stopPropagation()}
                              className="mt-2 inline-block text-xs text-sky-400 underline"
                            >
                              See more details
                            </a>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              {errors.selectedActivities ? (
                <p ref={errorRefs.selectedActivities} tabIndex={-1} className="text-sm text-rose-600">
                  {errors.selectedActivities}
                </p>
              ) : null}
            </fieldset>
          </div>
        )}

        {renderedSlide === "notes" && (
          <div className="w-full max-w-xl space-y-6 md:mx-auto">
            <TextAreaQuestion
              id="notes"
              label="Anything else you&apos;d like us to know?"
              value={form.notes}
              onChange={(value) => onFormChange("notes", value)}
            />
            {submitMessage?.type === "error" ? (
              <p className="text-sm text-rose-600">{submitMessage.text}</p>
            ) : null}
          </div>
        )}

        {renderedSlide === "success" && (
          <div className="-mt-10 flex min-h-[280px] w-full max-w-xl flex-col items-center justify-center text-center md:mx-auto">
            <p className="mb-4 text-sm uppercase tracking-[0.2em] text-teal-500">RSVP received</p>
            <h3 className="mb-3 text-3xl font-light text-stone-600 md:text-4xl">We got your RSVP! 😉</h3>
            <p className="max-w-xl text-stone-500">
              Thank you for sharing your details
            </p>
            <p className="mt-6 text-xs text-stone-500">
              Returning to view in {secondsUntilViewMode} seconds...
            </p>
            <button
              type="button"
              onClick={onViewMode}
              className="mt-4 rounded-lg bg-stone-500 px-6 py-2.5 text-white hover:bg-stone-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Back to View
            </button>
          </div>
        )}
      </div>

      {currentSlide !== "success" && (
        <div className="mt-auto flex shrink-0 flex-col gap-3 border-t border-white/40 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            {isFirstSlide && (
              hasSubmittedRsvp ? (
                <button
                  type="button"
                  onClick={onViewMode}
                  className={`w-full sm:w-auto ${modeButtonClass}`}
                >
                  Back to View
                </button>
              ) : null
            )}
            {!isFirstSlide && (
              <button
                type="button"
                onClick={onBack}
                className="w-full rounded-lg border border-stone-300 px-6 py-2.5 text-stone-700 hover:bg-stone-100 sm:w-auto disabled:cursor-not-allowed disabled:opacity-60"
              >
                BACK
              </button>
            )}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
            {isLastSlide ? (
              <button
                type="button"
                onClick={onSubmitForm}
                disabled={isSubmitting}
                className="w-full rounded-lg bg-stone-500 px-6 py-2.5 text-white hover:bg-stone-600 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                {isSubmitting ? "Submitting..." : "SUBMIT"}
              </button>
            ) : (
              <button
                type="button"
                onClick={onNext}
                className="w-full rounded-lg bg-stone-500 px-6 py-2.5 text-white hover:bg-stone-600 sm:w-auto disabled:cursor-not-allowed disabled:opacity-60"
              >
                NEXT
              </button>
            )}
          </div>
        </div>
      )}
    </form>
  </>
  );
};

export default RSVPEditState;
