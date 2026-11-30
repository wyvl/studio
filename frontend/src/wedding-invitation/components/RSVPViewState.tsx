import React from "react";

interface GuestType {
  name: string;
  type: string;
  dietaryRequirement: string;
}

interface TravelDetailsType {
  flightArrival?: string | null;
  hotelAddress?: string | null;
  needsShuttle?: boolean;
}

interface AfterWeddingDetailsType {
  joiningAfterWeddingActivities: string;
  groupDinner: string;
  activities: { name: string; date?: string }[];
  notInterested: boolean;
}

interface RSVPViewStateProps {
  guestNameLabel: string | null;
  attendanceText: string;
  guestsText:string;
  guests: GuestType[];
  travelDetails: TravelDetailsType;
  afterWeddingDetails: AfterWeddingDetailsType;
  formEmail: string;
  formPhone: string;
  formNotes: string;
  onNotGuest: () => void;
  onUpdateRsvp: () => void;
}

function formatDateTime(dateTime?: string | null) {
  if (!dateTime || dateTime === "Not provided") {
    return "Not provided";
  }

  const [date, time] = dateTime.split("T");
  if (!date || !time) {
    return dateTime;
  }

  const [year, month, day] = date.split("-");
  const [hours, minutes] = time.split(":");
  if (!year || !month || !day || !hours || !minutes) {
    return dateTime;
  }

  const hourNumber = Number(hours);
  if (Number.isNaN(hourNumber)) {
    return dateTime;
  }

  const ampm = hourNumber >= 12 ? "pm" : "am";
  const displayHours = hourNumber % 12 || 12;

  return `${day}/${month}/${year} ${displayHours}:${minutes}${ampm}`;
}

interface ContactInfoProps {
  attendanceText: string;
  formEmail: string;
  formPhone: string;
}

const ContactInfo: React.FC<ContactInfoProps> = ({ attendanceText, formEmail, formPhone }) => (
    attendanceText === "Attending" ? (
         <div className="flex items-baseline justify-between px-6">
            <p className="mb-1 text-xs uppercase tracking-[0.18em] text-stone-500">Contact</p>
            <div>
                <p className="text-right text-stone-800 text-sm">{formEmail || "Not provided"}</p>
                <p className="text-right text-stone-800 text-sm">{formPhone || "Phone not provided"}</p>
            </div>
        </div>
    ) : null
)

interface GuestsInfoProps {
  attendanceText: string;
  guests: GuestType[];
  guestsText: string;
}

const GuestsInfo: React.FC<GuestsInfoProps> = ({ attendanceText, guests, guestsText }) => (
    attendanceText === "Attending" ? (
        <div className=" border-b-2 border-stone-300 pb-4">
            <>
                <p className="mb-1 text-xs uppercase tracking-[0.18em] text-stone-500">Guests</p>
                {guests.length > 0 ? (
                    <div className="space-y-1">
                        {guests.map((guest) => (
                            <div key={`${guest.name}-${guest.type}`} className="flex items-baseline justify-between px-6">
                                <div>
                                    <p className="text-xs uppercase tracking-[0.18em] text-stone-800">{guest.name}</p>
                                    {guest.dietaryRequirement && <p className="text-stone-400 text-xs">{guest.dietaryRequirement}</p>}
                                </div>
                                <p className="text-stone-600 text-sm">{guest.type}</p>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-stone-800 text-sm">{guestsText}</p>
                )}
            </> 
    </div>) :  null
)

interface TravelInfoProps {
  travelDetails: TravelDetailsType;
  attendanceText: string;
}

const TravelInfo: React.FC<TravelInfoProps> = ({ travelDetails, attendanceText }) => (
    attendanceText === "Attending" ? (
    <div className=" border-b-2 border-stone-300 pb-4">
        <>
            <p className="mb-1 text-xs uppercase tracking-[0.18em] text-stone-500">Travel</p>
            {travelDetails ? (
                <>
                <div className="flex items-baseline justify-between px-6">
                    <p className="text-xs uppercase tracking-[0.18em] text-stone-500">Arrival </p>
                    <p className="text-stone-600 text-sm">{formatDateTime(travelDetails.flightArrival)}</p>
                </div>
                <div className="flex items-baseline justify-between px-6">
                    <p className="text-xs uppercase tracking-[0.18em] text-stone-500">hotel</p>
                    <p className="text-stone-600 text-sm">{travelDetails.hotelAddress || "Not provided"}</p>
                </div>
                <div className="flex items-baseline justify-between px-6">
                    <p className="text-xs uppercase tracking-[0.18em] text-stone-500">Shuttle</p>
                    <p className="text-stone-600 text-sm">{travelDetails.needsShuttle ? "Yes" : "No"}</p>       
                </div>
                {travelDetails.needsShuttle && (
                    <div className="mt-2">
                        <p className="text-stone-400 text-sm px-6">Pick up at Eclipse Apartment 8:40 am</p>
                        <a
                        href="https://www.google.com/maps/search/?api=1&query=112-118+Sheridan+St+Cairns+City"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sky-600 text-sm px-6 underline"
                        >
                        112-118 Sheridan St, Cairns City
                        </a>
                    </div>
                )}
                </>
            ): (
                <p className="text-stone-800 text-sm">{attendanceText === "Attending" ? "Travel details not provided." : "Travel details not required."}</p>
            )}
        </>
    </div>) : null
)

interface AfterWeddingInfoProps {
  afterWeddingDetails: AfterWeddingDetailsType;
  attendanceText: string;
}

const AfterWeddingInfo: React.FC<AfterWeddingInfoProps> = ({ afterWeddingDetails, attendanceText }) => (
    attendanceText === "Attending" && afterWeddingDetails && afterWeddingDetails.joiningAfterWeddingActivities === "Yes" ? (
    <div className=" border-b-2 border-stone-300 pb-4">
        <>
            <p className="mb-1 text-xs uppercase tracking-[0.18em] text-stone-500">After Wedding</p>
            <div className="flex items-baseline justify-between px-6">
                <p className="text-xs uppercase tracking-[0.18em] text-stone-500">Group Dinner</p>
                <p className="text-stone-600 text-sm">{afterWeddingDetails.groupDinner}</p>
            </div>
            {afterWeddingDetails.notInterested ? (
                <div className="flex items-baseline justify-between px-6">
                    <p className="text-xs uppercase tracking-[0.18em] text-stone-500">Activities</p>
                    <p className="text-stone-600 text-sm">Not interested</p>
                </div>
            ) : (
                <div className="text-left px-6">
                    <p className="text-xs uppercase tracking-[0.18em] text-stone-500 mt-1.5">Activities</p>
                    {afterWeddingDetails.activities.length > 0 ? (
                        <div className="mt-2 space-y-2">
                            {afterWeddingDetails.activities.map((activity, activityIndex) => (
                                <div key={`${activity.name}-${activityIndex}`}>
                                    <div className="flex items-start gap-3">
                                        <div className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-stone-300 bg-white/50 text-[10px] text-stone-500">
                                            {activityIndex + 1}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="rounded-lg border border-stone-200 bg-white/80 px-2 py-1 text-xs font-medium leading-4 text-stone-800 break-words">
                                                {activity.name}
                                            </p>
                                            {activity.date ? (
                                                <p className="mt-1 text-xs leading-4 text-stone-500">
                                                    {activity.date}
                                                </p>
                                            ) : null}
                                        </div>
                                    </div>
                                    {activityIndex < afterWeddingDetails.activities.length - 1 ? (
                                        <div className="ml-2.5 h-4 w-px bg-stone-300" aria-hidden="true" />
                                    ) : null}
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-stone-600 text-sm">None selected</p>
                    )}
                </div>
            )}
        </>
    </div>): null
) 

const RSVPViewState: React.FC<RSVPViewStateProps> = ({
  guestNameLabel,
  attendanceText,
  guestsText,
  guests,
  travelDetails,
  afterWeddingDetails,
  formEmail,
  formPhone,
  formNotes,
  onNotGuest,
  onUpdateRsvp
}) => (
  <div className="flex min-h-full flex-1 flex-col">
    <div className="flex min-h-full flex-1 flex-col">
        <div className="mt-4 text-center px-6">
        <p className="mb-2 shadow-md text-xs uppercase tracking-[0.2em] bg-teal-300 text-white rounded-full py-1 px-3 inline-block noto-serif-tc-400"> ● Submitted ●</p>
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
        <h2
            className="text-stone-400 text-4xl tracking-[20px] noto-serif-tc-400 font-black mb-2 ml-2"
            style={{ WebkitTextFillColor: 'transparent', WebkitTextStroke: '1px currentColor' }}
            >
            RSVP
            </h2>
        <p className="text-stone-500 noto-serif-tc">Feel free to change it before the RSVP due date.</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 mt-4">
        <div className=" border-b-2 border-stone-300 pb-4">
            <div className="flex items-baseline justify-between px-6">
                <p className="mb-1 text-xs uppercase tracking-[0.18em] text-stone-500">Attendance</p>
                <p className="text-stone-800 text-sm text-right">{attendanceText}</p>
            </div>
            <ContactInfo attendanceText={attendanceText} formEmail={formEmail} formPhone={formPhone} />
        </div>
        
        <GuestsInfo guests={guests} guestsText={guestsText} attendanceText={attendanceText} />
        <TravelInfo travelDetails={travelDetails} attendanceText={attendanceText} />
        <AfterWeddingInfo afterWeddingDetails={afterWeddingDetails} attendanceText={attendanceText} />

        <div className=" pb-4">
            <div
                className={`flex items-baseline justify-between gap-2 px-6 ${
                    formNotes
                    ? "flex-col justify-items-stretch" 
                    : "flex-row"
                }`}
            >
            <p className={`mb-1  text-xs uppercase tracking-[0.18em] text-stone-500 ${formNotes ? "w-full justify-self-center" : ""}`}>
                Notes
            </p>

            <p
                className={`text-stone-600 text-sm ${
                formNotes ? "text-right" : ""
                }`}
            >
                {formNotes || "No notes"}
            </p>
            </div>
        </div>
        </div>
    </div>

    <div className="flex justify-center mb-3">
      <button
        type="button"
        onClick={onUpdateRsvp}
        className="rounded-lg bg-stone-500 px-6 py-2.5 text-white hover:bg-stone-600 disabled:cursor-not-allowed disabled:opacity-60"
      >
        UPDATE RSVP
      </button>
    </div>
  </div>
);

export default RSVPViewState;
