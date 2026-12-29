import { apiRequest } from './apiClient';

export function createReservation(accessToken, reservation) {
  return apiRequest('/api/reservations', accessToken, {
    method: 'POST',
    body: JSON.stringify(reservation),
  });
}

export function getMyReservations(
  accessToken,
  { from, to, status = [] } = {},
  signal
) {
  const params = new URLSearchParams();

  if (from) params.set('from', from);
  if (to) params.set('to', to);

  status.forEach((value) => params.append('status', value));

  const query = params.toString();

  return apiRequest(
    `/api/reservations/me${query ? `?${query}` : ''}`,
    accessToken,
    { signal }
  );
}

export function cancelReservation(accessToken, id) {
  return apiRequest(
    `/api/reservations/${encodeURIComponent(id)}`,
    accessToken,
    { method: 'DELETE' }
  );
}