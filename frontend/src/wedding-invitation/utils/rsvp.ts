import type { RSVPFormPayload } from "./rsvpForm";

const RSVP_URL = import.meta.env.VITE_RSVP_URL;

// Saves a guest's RSVP. Returns false (after logging) on any failure.
export const submitRsvp = async (inviteCode: string, payload: RSVPFormPayload): Promise<boolean> => {
  try {
    const response = await fetch(RSVP_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ invite: inviteCode, data: payload })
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

export type FetchRsvpResult =
  | { status: "found"; data: RSVPFormPayload | undefined }
  | { status: "not-found" };

// Loads a saved RSVP. "not-found" means the guest hasn't replied yet; throws on any other failure.
export const fetchRsvp = async (inviteCode: string): Promise<FetchRsvpResult> => {
  const params = new URLSearchParams({ invite: inviteCode });
  const response = await fetch(`${RSVP_URL}?${params.toString()}`, { method: "GET" });
  if (response.status === 404) return { status: "not-found" };
  if (response.status === 200) {
    const body = (await response.json()) as { data?: RSVPFormPayload };
    return { status: "found", data: body.data };
  }
  throw new Error(`RSVP fetch failed with status: ${response.status}`);
};
