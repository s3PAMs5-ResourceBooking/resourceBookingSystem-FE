import { apiRequest } from './apiClient';

export function getResources(
  accessToken,
  {
    q = '',
    location = '',
    typeId = '',
    page = 0,
    size = 12,
  } = {},
  signal
) {
  const params = new URLSearchParams({
    page: String(page),
    size: String(size),
  });

  if (q.trim()) params.set('q', q.trim());
  if (location.trim()) params.set('location', location.trim());
  if (typeId) params.set('typeId', typeId);

  return apiRequest(
    `/api/resources?${params.toString()}`,
    accessToken,
    { signal }
  );
}
export function getResource(accessToken, id, signal) {
  return apiRequest(
    `/api/resources/${encodeURIComponent(id)}`,
    accessToken,
    { signal }
  );
}

export function getResourceOccupancy(
  accessToken,
  id,
  from,
  to,
  signal
) {
  const params = new URLSearchParams({ from, to });

  return apiRequest(
    `/api/resources/${encodeURIComponent(id)}/occupancy?${params}`,
    accessToken,
    { signal }
  );
}
export function getAvailableResources(
  accessToken,
  { from, to, page = 0, size = 3 },
  signal
) {
  const params = new URLSearchParams({
    from,
    to,
    page: String(page),
    size: String(size),
  });

  return apiRequest(
    `/api/resources/available?${params}`,
    accessToken,
    { signal }
  );
}