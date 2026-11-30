// Ported from the former Cloud Functions backend (utils/socialUsers.ts).
// The assert* helpers return the error Response instead of writing it.
import { get, UserRecord } from '../../db';
import { json } from '../../http';

export interface ResolvedUser {
  id: string;
  name: string;
  avatarUrl: string | null;
}

function toResolvedUser(data: UserRecord): ResolvedUser {
  return { id: data.id, name: data.name, avatarUrl: data.avatarUrl ?? null };
}

export async function getUserDocIfExists(userID: unknown): Promise<UserRecord | null> {
  if (typeof userID !== 'string' || userID.trim().length === 0) {
    return null;
  }
  return (await get<UserRecord>('users', userID)) ?? null;
}

export async function getUserIfExists(userID: unknown): Promise<ResolvedUser | null> {
  const doc = await getUserDocIfExists(userID);
  return doc ? toResolvedUser(doc) : null;
}

export async function assertUserExists(userID: unknown): Promise<ResolvedUser | Response> {
  const user = await getUserIfExists(userID);
  if (!user) {
    return json(404, { error: 'User not found.' });
  }
  return user;
}

export async function assertUserHasPermission(userID: unknown, permission: string): Promise<ResolvedUser | Response> {
  const doc = await getUserDocIfExists(userID);
  if (!doc) {
    return json(404, { error: 'User not found.' });
  }
  const permissions = Array.isArray(doc.permissions) ? doc.permissions : [];
  if (!permissions.includes(permission)) {
    return json(403, {
      error: 'You do not have permission to perform this action.',
      missingPermission: permission,
    });
  }
  return toResolvedUser(doc);
}
