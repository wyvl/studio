// crypto.randomUUID only exists in secure contexts; the dev server is also reachable
// over plain-http LAN IPs, so fall back to a time + random id there.
export function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().replace(/-/g, '');
  }
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

export function nowIso(): string {
  return new Date().toISOString();
}

// Millis for an ISO string (or null), for sorting records that store timestamps as strings.
export function isoMillis(value: string | null | undefined): number {
  if (!value) return 0;
  const ms = Date.parse(value);
  return Number.isNaN(ms) ? 0 : ms;
}
