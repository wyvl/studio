// Ported from the former Cloud Functions backend (rsvp.ts). The notification email is skipped.
import { get, put, RsvpRecord } from '../db';
import { bodyObject, DemoRequest, json, methodNotAllowed, text } from '../http';
import { nowIso } from '../ids';
import { validateInviteCode } from './invitations';

export async function rsvp(req: DemoRequest): Promise<Response> {
  if (req.method === 'GET') {
    const normalizedInvite = validateInviteCode(req);
    if (normalizedInvite instanceof Response) {
      return normalizedInvite;
    }

    const record = await get<RsvpRecord>('rsvps', normalizedInvite);
    if (!record) {
      return json(404, { error: 'invite code not found' });
    }
    return json(200, { data: record.data, updatedat: record.updatedAt });
  }

  if (req.method !== 'POST') {
    return methodNotAllowed();
  }

  const { data } = bodyObject(req);
  const normalizedInvite = validateInviteCode(req);
  if (normalizedInvite instanceof Response) {
    return normalizedInvite;
  }

  const record: RsvpRecord = { invite: normalizedInvite, data, updatedAt: nowIso() };
  await put('rsvps', record);
  console.info(`demo: RSVP saved for "${normalizedInvite}"; notification email skipped.`);
  return text(200, 'OK');
}
