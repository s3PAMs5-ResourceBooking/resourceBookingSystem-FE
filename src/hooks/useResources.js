import { useEffect, useState } from 'react';
import { useAuth } from 'react-oidc-context';

import { getResources } from '../api/resourcesApi';

export function useResources({
  q = '',
  location = '',
  typeId = '',
  page = 0,
  size = 12,
} = {}) {
  const { user } = useAuth();
  const accessToken = user?.access_token;

  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);

  const requestKey = JSON.stringify([
    q, location, typeId, page, size, attempt,
  ]);

  useEffect(() => {
    if (!accessToken) return;

    const controller = new AbortController();

    getResources(
      accessToken,
      { q, location, typeId, page, size },
      controller.signal
    )
      .then((data) => {
        if (!controller.signal.aborted) {
          setResult({ key: requestKey, data, error: null });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setResult({ key: requestKey, data: null, error });
        }
      });

    return () => controller.abort();
  }, [accessToken, q, location, typeId, page, size, requestKey]);

  const current = result?.key === requestKey ? result : null;

  return {
    resources: current?.data?.content ?? [],
    totalElements: current?.data?.totalElements ?? 0,
    totalPages: current?.data?.totalPages ?? 0,
    error: current?.error ?? null,
    isLoading: current === null,
    reload: () => setAttempt((value) => value + 1),
  };
}