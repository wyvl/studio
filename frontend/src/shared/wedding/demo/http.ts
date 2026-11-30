import { DEMO_LATENCY_MS } from './config';

// A normalized intercepted fetch, as handed to every demo handler.
export interface DemoRequest {
  method: string;
  url: URL;
  query: URLSearchParams;
  headers: Headers;
  body: unknown;
}

export type DemoHandler = (req: DemoRequest) => Promise<Response>;

export function json(status: number, body: unknown, headers?: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

export function text(status: number, body: string, headers?: Record<string, string>): Response {
  return new Response(body, {
    status,
    headers: { 'Content-Type': 'text/plain', ...headers },
  });
}

export function noContent(): Response {
  return new Response(null, { status: 204 });
}

export function methodNotAllowed(): Response {
  return text(405, 'Method Not Allowed');
}

export function delay(ms: number = DEMO_LATENCY_MS): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// First value of a query param, mirroring the backend's singleQueryParam.
export function queryParam(req: DemoRequest, name: string): string | undefined {
  return req.query.get(name) ?? undefined;
}

// JSON request body as an object (the backend's `req.body || {}`).
export function bodyObject(req: DemoRequest): Record<string, unknown> {
  return req.body && typeof req.body === 'object' && !(req.body instanceof Blob)
    ? (req.body as Record<string, unknown>)
    : {};
}

// Parses the shared `limit` query param (default 30, integer 1-100), or returns the 400.
export function parseLimit(raw: string | undefined): number | Response {
  if (typeof raw === 'string' && raw.trim().length > 0) {
    const parsed = Number(raw);
    if (!Number.isInteger(parsed) || parsed <= 0 || parsed > 100) {
      return json(400, { error: 'limit must be an integer between 1 and 100.' });
    }
    return parsed;
  }
  return 30;
}

// Firestore-style cursor pagination over an already-sorted list: records strictly after
// the cursor record (by the same comparator, so a cursor outside the filtered set still
// positions correctly), then `limit` of them. nextPageToken is the last id of a full page.
export function paginate<T extends { id: string }>(
  sorted: T[],
  compare: (a: T, b: T) => number,
  cursor: T | undefined,
  limit: number
): { page: T[]; nextPageToken: string | null } {
  const after = cursor ? sorted.filter((r) => compare(r, cursor) > 0) : sorted;
  const page = after.slice(0, limit);
  return { page, nextPageToken: page.length === limit ? page[page.length - 1].id : null };
}

export function compareIds(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
