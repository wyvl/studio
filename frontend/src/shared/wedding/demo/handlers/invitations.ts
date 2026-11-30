// Ported from the former Cloud Functions backend (invitations.ts) (+ utils/invite.ts, utils/inviteResolver.ts).
import { demoInvitations } from '../data/invitations';
import { bodyObject, DemoRequest, json } from '../http';

export function resolveInviteCode(inviteCode: string): string | null {
  const normalizedInviteCode = inviteCode.trim().toLowerCase();
  const match = demoInvitations.find((guest) => guest.invite.toLowerCase() === normalizedInviteCode);
  return match?.invite ?? null;
}

// validateInviteCode: body invite (POST) or query invite (GET); returns the canonical
// invite or the 404 Response.
export function validateInviteCode(req: DemoRequest): string | Response {
  const bodyInvite = bodyObject(req).invite;
  const invite = typeof bodyInvite === 'string' ? bodyInvite : req.query.get('invite') ?? undefined;

  if (typeof invite !== 'string' || invite.trim().length === 0) {
    return json(404, { error: 'invite code not found' });
  }
  const normalizedInvite = resolveInviteCode(invite);
  if (!normalizedInvite) {
    return json(404, { error: 'invite code not found' });
  }
  return normalizedInvite;
}

export async function invitations(req: DemoRequest): Promise<Response> {
  const normalizedInvite = validateInviteCode(req);
  if (normalizedInvite instanceof Response) {
    return normalizedInvite;
  }

  const guest = demoInvitations.find((g) => g.invite === normalizedInvite);
  if (!guest) {
    return json(404, { error: `Guest not found for invite: ${normalizedInvite}` });
  }
  return json(200, guest);
}
