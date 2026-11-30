// Ported from the former Cloud Functions backend (hashTags.ts).
import { getAll, HashTagRecord } from '../db';
import { compareIds, DemoRequest, json, methodNotAllowed, queryParam } from '../http';
import { assertUserExists } from './shared/socialUsers';

function byOrderThenId(a: { id: string; order: number | null }, b: { id: string; order: number | null }): number {
  const ao = a.order ?? Number.MAX_SAFE_INTEGER;
  const bo = b.order ?? Number.MAX_SAFE_INTEGER;
  return ao !== bo ? ao - bo : a.id.localeCompare(b.id);
}

export async function hashTags(req: DemoRequest): Promise<Response> {
  if (req.method !== 'GET') {
    return methodNotAllowed();
  }

  const caller = await assertUserExists(queryParam(req, 'callerUserID'));
  if (caller instanceof Response) {
    return caller;
  }

  const startWith = (queryParam(req, 'startWith') ?? '').trim().toLowerCase();

  const keysRaw = queryParam(req, 'keys');
  const keys = keysRaw ? [...new Set(keysRaw.split(',').map((k) => k.trim().toLowerCase()).filter(Boolean))] : [];

  if (keysRaw !== undefined && keys.length > 30) {
    return json(400, { error: 'keys accepts at most 30 entries.' });
  }

  const all = (await getAll<HashTagRecord>('hashTags')).map((d) => ({ id: d.id, name: d.name, order: d.order ?? null }));

  if (keys.length > 0) {
    const byId = new Map(all.map((d) => [d.id, d]));
    const result = keys.filter((key) => byId.has(key)).map((key) => byId.get(key)!).sort(byOrderThenId);
    return json(200, { hashTags: result });
  }

  if (startWith) {
    const result = all
      .filter((d) => d.id.startsWith(startWith))
      .sort((a, b) => compareIds(a.id, b.id))
      .slice(0, 20)
      .sort(byOrderThenId);
    return json(200, { hashTags: result });
  }

  return json(200, { hashTags: all.sort(byOrderThenId) });
}
