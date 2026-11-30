import { useEffect, useState } from "react";
import InviteCodeForm from "../components/InviteCodeForm";
import RSVPForm, { RSVPFormPayload } from "../components/RSVPForm";
import { getInviteCode } from "../utils/inviteCode";
import { fetchInvitationByInvite, GuestPayload } from "../utils/invitation";

interface RSVPTabProps {
  rsvpRef: React.RefObject<HTMLDivElement | null>;
}

const DEFAULT_RSVP_STATE: RSVPFormPayload = {
  isSubmitted: false,
  attendanceStatus: true,
  email: "",
  phone: "",
  notes: "",
  hotelAddress: "",
  flightArrival: "",
  needsShuttle: true,
  joinAfterWeddingActivities: false,
  joinGroupDinner: false,
  selectedActivities: [],
  guests: [
    {
      name: "",
      type: "adult",
      dietaryRequirement: ""
    }
  ]
};

const buildPrefillFromInvitation = (guest: GuestPayload): RSVPFormPayload => ({
  ...DEFAULT_RSVP_STATE,
  isSubmitted: false,
  guests:
    guest.guests?.map((guest) => ({
      name: guest.name ?? "",
      type: guest.type ?? "adult",
      dietaryRequirement: ""
    })) ?? DEFAULT_RSVP_STATE.guests
});

const RSVPTab: React.FC<RSVPTabProps> = ({ rsvpRef }) => {
  const [inviteCode, setInviteCode] = useState<string | null>(() => getInviteCode());
  const [prefillData, setPrefillData] = useState<RSVPFormPayload>(DEFAULT_RSVP_STATE);
  const [isLoading, setIsLoading] = useState(Boolean(inviteCode));
  const [inviteErrorMessage, setInviteErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (payload: RSVPFormPayload) => {
    if (!inviteCode) {
      console.error("Unable to submit RSVP: missing invite code.");
      return false;
    }

    try {
      const response = await fetch("https://us-central1-demo.cloudfunctions.net/rsvp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          invite: inviteCode,
          data: payload
        })
      });

      if (!response.ok) {
        console.error(`Failed to submit RSVP. Status: ${response.status}`);
        return false;
      }
      return true;
    } catch (error) {
      console.error("Error submitting RSVP:", error);
      return false;
    }
  };

  useEffect(() => {
    if (!inviteCode) {
      setPrefillData(DEFAULT_RSVP_STATE);
      setInviteErrorMessage(null);
      setIsLoading(false);
      return;
    }

    setInviteErrorMessage(null);
    setIsLoading(true);
    const fetchRsvpData = async () => {
      try {
        const searchParams = new URLSearchParams({ invite: inviteCode });
        const response = await fetch(
          `https://us-central1-demo.cloudfunctions.net/rsvp?${searchParams.toString()}`,
          { method: "GET" }
        );

        if (response.status === 404) {
          const guest = await fetchInvitationByInvite(inviteCode);
          if (guest) {
            setPrefillData(buildPrefillFromInvitation(guest));
            setInviteErrorMessage(null);
          } else {
            setInviteErrorMessage("We couldn't find an invite for that code. Please try another invite code.");
          }
          setIsLoading(false);
          return;
        }

        if (response.status === 200) {
          const body = (await response.json()) as { data?: RSVPFormPayload };
          setPrefillData(body.data ?? DEFAULT_RSVP_STATE);
          setInviteErrorMessage(null);
          setIsLoading(false);
          return;
        }

        console.error(`RSVP fetch failed with status: ${response.status}`);
        setPrefillData(DEFAULT_RSVP_STATE);
        setInviteErrorMessage("We couldn't load your RSVP right now. Please try again.");
        setIsLoading(false);
      } catch (error) {
        console.error("Error fetching RSVP details:", error);
        setPrefillData(DEFAULT_RSVP_STATE);
        setInviteErrorMessage("We couldn't load your RSVP right now. Please try again.");
        setIsLoading(false);
      }
    };

    fetchRsvpData();
  }, [inviteCode]);

  return (
    <div ref={rsvpRef} id="rsvp" className="w-screen text-center relative">
      {!inviteCode || isLoading ? (
        <InviteCodeForm onSuccess={setInviteCode} isExternallySubmitting={isLoading} initialCode={inviteCode || ""} />
      ) : inviteErrorMessage ? (
        <RSVPForm onSubmit={handleSubmit} inviteErrorMessage={inviteErrorMessage} />
      ) : (
        <RSVPForm onSubmit={handleSubmit} prefillData={prefillData} />
      )}
    </div>
  );
};

export default RSVPTab;
