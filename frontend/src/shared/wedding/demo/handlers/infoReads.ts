// Ported from the former Cloud Functions backend (infoReads.ts).
import { InfoReadsRecord, tx } from '../db';
import { bodyObject, DemoRequest, json, methodNotAllowed, queryParam } from '../http';
import { nowIso } from '../ids';
import { assertUserExists } from './shared/socialUsers';

export async function infoReads(req: DemoRequest): Promise<Response> {
  if (req.method === 'GET') {
    const userID = queryParam(req, 'userID');
    if (typeof userID !== 'string' || userID.trim().length === 0) {
      return json(400, { error: 'userID query parameter is required.' });
    }

    const user = await assertUserExists(userID.trim());
    if (user instanceof Response) return user;

    const record = await tx(['infoReads'], 'readonly', (t) => t.get<InfoReadsRecord>('infoReads', user.id));
    return json(200, { read: record?.readAt ?? {} });
  }

  if (req.method === 'POST') {
    const { userID, infoId } = bodyObject(req);

    if (typeof userID !== 'string' || userID.trim().length === 0) {
      return json(400, { error: 'userID is required.' });
    }
    if (typeof infoId !== 'string' || infoId.trim().length === 0) {
      return json(400, { error: 'infoId is required.' });
    }

    const user = await assertUserExists(userID.trim());
    if (user instanceof Response) return user;

    // Merge just this info id into readAt (Firestore set with merge: true).
    const read = await tx(['infoReads'], 'readwrite', async (t) => {
      const now = nowIso();
      const existing = await t.get<InfoReadsRecord>('infoReads', user.id);
      const readAt = { ...(existing?.readAt ?? {}), [infoId.trim()]: now };
      await t.put('infoReads', { userID: user.id, readAt, updatedAt: now } satisfies InfoReadsRecord);
      return readAt;
    });

    return json(200, { read });
  }

  return methodNotAllowed();
}
