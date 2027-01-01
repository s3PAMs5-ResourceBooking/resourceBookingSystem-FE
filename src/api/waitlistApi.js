import { apiRequest } from './apiClient';

export function getMyWaitlist(
  accessToken,
  { page = 0, size = 50 } = {},
  signal
) {
  const params = new URLSearchParams({
    page: String(page),
    size: String(size),
  });

  return apiRequest(
    `/api/waitlist/me?${params}`,
    accessToken,
    { signal }
  );
}

export async function getWaitingCount(accessToken, signal) {
  const firstPage = await getMyWaitlist(
    accessToken,
    { page: 0 },
    signal
  );

  const countWaiting = (entries) =>
    entries.filter((entry) => entry.status === 'WAITING').length;

  let count = countWaiting(firstPage.content);

  for (let page = 1; page < firstPage.totalPages; page++) {
    const result = await getMyWaitlist(
      accessToken,
      { page },
      signal
    );

    count += countWaiting(result.content);
  }

  return count;
}

export function joinWaitlist(accessToken, entry) {
  return apiRequest('/api/waitlist', accessToken, {
    method: 'POST',
    body: JSON.stringify(entry),
  });
}

export function leaveWaitlist(accessToken, id) {
  return apiRequest(
    `/api/waitlist/${encodeURIComponent(id)}`,
    accessToken,
    { method: 'DELETE' }
  );
}
