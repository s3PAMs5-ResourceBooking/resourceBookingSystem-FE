import { apiRequest } from './apiClient';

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