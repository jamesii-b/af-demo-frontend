import { SHARE_SERVICE_KEY, SHARE_SERVICE_URL } from '../config';
import { ApiError } from './client';
import type { Note, ShareLink } from './types';

const SHARE_TTL_DAYS = 7;

/** Publishes a read-only snapshot of a note and returns its public link. */
export async function createShareLink(note: Note): Promise<ShareLink> {
  const res = await fetch(`${SHARE_SERVICE_URL}/v1/links`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${SHARE_SERVICE_KEY}`,
    },
    body: JSON.stringify({ title: note.title, body: note.body, ttl_days: SHARE_TTL_DAYS }),
  });
  if (!res.ok) {
    throw new ApiError(res.status, 'Could not create a share link');
  }
  return (await res.json()) as ShareLink;
}
