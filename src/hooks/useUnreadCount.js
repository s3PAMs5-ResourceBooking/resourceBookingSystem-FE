import { useEffect, useState } from 'react';
import { useAuth } from 'react-oidc-context';

import { getUnreadCount, NOTIFICATIONS_CHANGED } from '../api/notificationsApi';

export function useUnreadCount() {
  const { user } = useAuth();
  const accessToken = user?.access_token;

  const [unreadCount, setUnreadCount] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const refresh = () => setAttempt((value) => value + 1);

    window.addEventListener(NOTIFICATIONS_CHANGED, refresh);
    return () => window.removeEventListener(NOTIFICATIONS_CHANGED, refresh);
  }, []);

  useEffect(() => {
    if (!accessToken) return;

    const controller = new AbortController();

    getUnreadCount(accessToken, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setUnreadCount(data.unread);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setUnreadCount(null);
        }
      });

    return () => controller.abort();
  }, [accessToken, attempt]);

  return unreadCount;
}
