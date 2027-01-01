import { apiRequest } from './apiClient';

export const NOTIFICATIONS_CHANGED = 'rbs:notifications-changed';

export function getMyNotifications(
  accessToken,
  { unread = false, page = 0, size = 5 } = {},
  signal
) {
  const params = new URLSearchParams({
    unread: String(unread),
    page: String(page),
    size: String(size),
  });

  return apiRequest(
    `/api/notifications/me?${params}`,
    accessToken,
    { signal }
  );
}

export function getUnreadCount(accessToken, signal) {
  return apiRequest(
    '/api/notifications/me/unread-count',
    accessToken,
    { signal }
  );
}

export async function markNotificationRead(accessToken, id) {
  const result = await apiRequest(
    `/api/notifications/${encodeURIComponent(id)}/read`,
    accessToken,
    { method: 'POST' }
  );

  window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED));
  return result;
}

export async function markAllNotificationsRead(accessToken) {
  const result = await apiRequest(
    '/api/notifications/me/read-all',
    accessToken,
    { method: 'POST' }
  );

  window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED));
  return result;
}
