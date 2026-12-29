import { useEffect, useState } from 'react';
import { useAuth } from 'react-oidc-context';

import { getMyReservations } from '../api/reservationsApi';

export function useMyReservations() {
  const { user } = useAuth();
  const accessToken = user?.access_token;

  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!accessToken) return;

    const controller = new AbortController();

    getMyReservations(accessToken, {}, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setResult({
            attempt,
            data,
            error: null,
          });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setResult({
            attempt,
            data: null,
            error,
          });
        }
      });

    return () => controller.abort();
  }, [accessToken, attempt]);

  const current = result?.attempt === attempt ? result : null;

  return {
    reservations: current?.data ?? [],
    error: current?.error ?? null,
    isLoading: current === null,
    reload: () => setAttempt((value) => value + 1),
  };
}