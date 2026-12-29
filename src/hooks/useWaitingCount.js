import { useEffect, useState } from 'react';
import { useAuth } from 'react-oidc-context';

import { getWaitingCount } from '../api/waitlistApi';

export function useWaitingCount() {
  const { user } = useAuth();
  const accessToken = user?.access_token;

  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!accessToken) return;

    const controller = new AbortController();

    getWaitingCount(accessToken, controller.signal)
      .then((count) => {
        if (!controller.signal.aborted) {
          setResult({ attempt, count, error: null });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setResult({ attempt, count: null, error });
        }
      });

    return () => controller.abort();
  }, [accessToken, attempt]);

  const current = result?.attempt === attempt ? result : null;

  return {
    waitingCount: current?.count ?? 0,
    error: current?.error ?? null,
    isLoading: current === null,
    reload: () => setAttempt((value) => value + 1),
  };
}