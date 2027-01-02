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

export function updateReservation(accessToken, id, reservation) {
  return apiRequest(
    `/api/reservations/${encodeURIComponent(id)}`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify(reservation),
    }
  );
}

export function checkInReservation(accessToken, id) {
  return apiRequest(
    `/api/reservations/${encodeURIComponent(id)}/check-in`,
    accessToken,
    { method: 'POST' }
  );
}

export function previewReservationSeries(accessToken, payload) {
  return apiRequest('/api/reservations/series/preview', accessToken, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function createReservationSeries(accessToken, payload) {
  return apiRequest('/api/reservations/series', accessToken, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function cancelReservationSeries(accessToken, id) {
  return apiRequest(
    `/api/reservations/series/${encodeURIComponent(id)}`,
    accessToken,
    { method: 'DELETE' }
  );
}

export function exportReservationsCalendar(accessToken) {
  return apiRequest('/api/reservations/me/export.ics', accessToken, {
    headers: { Accept: 'text/calendar' },
  });
}

export function getCalendarSubscription(accessToken, signal) {
  return apiRequest('/api/me/calendar-subscription', accessToken, {
    signal,
  });
}

export function regenerateCalendarSubscription(accessToken) {
  return apiRequest('/api/me/calendar-subscription', accessToken, {
    method: 'POST',
  });
}