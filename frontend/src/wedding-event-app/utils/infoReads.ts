export const INFO_READS_URL = import.meta.env.VITE_INFO_READS_URL || 'http://localhost:8080';

// Maps infoId -> ISO timestamp this user last read that circle.
export type ReadTimestamps = Record<string, string>;

export const fetchReadTimestamps = async (userID: string): Promise<ReadTimestamps> => {
  const params = new URLSearchParams({ userID });
  const res = await fetch(`${INFO_READS_URL}?${params.toString()}`);
  if (!res.ok) {
    throw new Error('Failed to load read state');
  }
  const data = await res.json();
  return data.read ?? {};
};

export const markInfoRead = async (userID: string, infoId: string): Promise<ReadTimestamps> => {
  const res = await fetch(INFO_READS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userID, infoId })
  });

  if (!res.ok) {
    throw new Error('Failed to mark info as read');
  }

  const data = await res.json();
  return data.read ?? {};
};
