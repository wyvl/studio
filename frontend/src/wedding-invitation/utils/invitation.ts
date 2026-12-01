import type { GuestType } from "../components/Questions";

interface Guest {
  name: string;
  type?: GuestType;
  id?: string;
}

export interface GuestPayload {
  invite: string;
  messageTopFirst: string;
  messageTopSecond: string;
  messageMiddle: string;
  messageEnding: string;
  guests?: Guest[];
}

export const fetchInvitationByInvite = async (inviteCode: string): Promise<GuestPayload | null> => {
  const params = new URLSearchParams({ invite: inviteCode });
  const response = await fetch(`${import.meta.env.VITE_INVITATIONS_URL}?${params.toString()}`, {
    method: "GET"
  });

  if (response.status === 404) {
    return null;
  }

  if (response.status === 200) {
    return (await response.json()) as GuestPayload;
  }

  console.error(`Guest verification failed with status: ${response.status}`);
  return null;
};
