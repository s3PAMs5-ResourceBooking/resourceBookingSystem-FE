import { useEffect, useState } from 'react';
import { useAuth } from 'react-oidc-context';

import { getMyNotifications } from '../api/notificationsApi';

export function useNotifications({
  unread = false,
  page = 0,
  size = 5,
} = {}) {
  const { user } = useAuth();
  const accessToken = user?.access_token;

  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);

  const requestKey = JSON.stringify([
    unread,
    page,
    size,
    attempt,
  ]);

  useEffect(() => {
    if (!accessToken) return;

    const controller = new AbortController();

    getMyNotifications(
      accessToken,
      { unread, page, size },
      controller.signal
    )
      .then((data) => {
        if (!controller.signal.aborted) {
          setResult({
            key: requestKey,
            data,
            error: null,
          });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setResult({
            key: requestKey,
            data: null,
            error,
          });
        }
      });

    return () => controller.abort();
  }, [accessToken, unread, page, size, requestKey]);

  const current = result?.key === requestKey ? result : null;

  return {
    notifications: current?.data?.content ?? [],
    totalElements: current?.data?.totalElements ?? 0,
    totalPages: current?.data?.totalPages ?? 0,
    error: current?.error ?? null,
    isLoading: current === null,
    reload: () => setAttempt((value) => value + 1),
  };
}