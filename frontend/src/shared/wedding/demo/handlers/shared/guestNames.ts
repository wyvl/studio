// Port of buildFromDisplayName in the former backend's guestNames.ts.

// Builds the "from" display string for a guestbook message's writers, in the given
// order: 1 writer -> just the name; 2 -> joined with " & "; 3+ -> comma-joined, with
// the final pair joined by " & " and no comma before it.
export function buildFromDisplayName(names: string[]): string {
  const cleaned = names.map((n) => n.trim()).filter(Boolean);

  if (cleaned.length <= 1) {
    return cleaned[0] ?? '';
  }

  if (cleaned.length === 2) {
    return cleaned.join(' & ');
  }

  return `${cleaned.slice(0, -1).join(', ')} & ${cleaned[cleaned.length - 1]}`;
}
