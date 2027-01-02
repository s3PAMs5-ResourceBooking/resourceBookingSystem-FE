import { useEffect, useState } from 'react';
import { useAuth } from 'react-oidc-context';

export function useAdminQuery(fetcher, params) {
  const { user } = useAuth();
  const token = user?.access_token;
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const paramsKey = JSON.stringify(params);
  const requestKey = JSON.stringify([paramsKey, attempt]);

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    fetcher(token, JSON.parse(paramsKey), controller.signal)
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
  }, [token, fetcher, paramsKey, requestKey]);

  const current = result?.key === requestKey ? result : null;
  return {
    data: current?.data ?? null,
    error: current?.error ?? null,
    isLoading: current === null,
    reload: () => setAttempt((value) => value + 1),
  };
}
