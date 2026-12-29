import { useEffect, useState } from 'react';
import { useAuth } from 'react-oidc-context';

import { getUnreadCount } from '../api/notificationsApi';

export function useUnreadCount() {
  const { user } = useAuth();
  const accessToken = user?.access_token;

  const [unreadCount, setUnreadCount] = useState(null);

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
  }, [accessToken]);

  return unreadCount;
}