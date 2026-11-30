// Ported from the former Cloud Functions backend (users.ts).
import { getAll, UserRecord } from '../db';
import { compareIds, DemoRequest, json, methodNotAllowed, queryParam } from '../http';
import { assertUserExists, getUserDocIfExists, getUserIfExists, ResolvedUser } from './shared/socialUsers';

export async function users(req: DemoRequest): Promise<Response> {
  if (req.method !== 'GET') {
    return methodNotAllowed();
  }

  const caller = await assertUserExists(queryParam(req, 'callerUserID'));
  if (caller instanceof Response) {
    return caller;
  }

  const id = queryParam(req, 'id');
  if (typeof id === 'string' && id.trim().length > 0) {
    const user = await getUserDocIfExists(id);
    if (!user) {
      return json(404, { error: 'User not found.' });
    }

    const relatedUsers = (await Promise.all(user.relatedUserIDs.map((relatedID) => getUserIfExists(relatedID)))).filter(
      (u): u is ResolvedUser => u !== null
    );

    return json(200, {
      id: user.id,
      name: user.name,
      avatarUrl: user.avatarUrl ?? null,
      relatedUsers,
      permissions: Array.isArray(user.permissions) ? user.permissions : [],
    });
  }

  const idStartWith = (queryParam(req, 'idStartWith') ?? '').trim().toLowerCase();
  const all = await getAll<UserRecord>('users');
  const result = all
    .filter((u) => !idStartWith || u.id.startsWith(idStartWith))
    .sort((a, b) => compareIds(a.id, b.id))
    .map((u) => ({ id: u.id, name: u.name, avatarUrl: u.avatarUrl ?? null }));

  return json(200, { users: result });
}
