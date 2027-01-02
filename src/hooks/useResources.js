import { useEffect, useState } from 'react';
import { useAuth } from 'react-oidc-context';

import { getResources, getAvailableResources } from '../api/resourcesApi';

export function useResources({
  q = '',
  location = '',
  typeId = '',
  from = '',
  to = '',
  attributes = {},
  page = 0,
  size = 12,
  enabled = true,
} = {}) {
  const { user } = useAuth();
  const accessToken = user?.access_token;

  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);

  const attributeKey = JSON.stringify(Object.entries(attributes).sort(([a], [b]) =>
    a.localeCompare(b)));
  const requestKey = JSON.stringify([
    q, location, typeId, from, to, attributeKey, page, size, attempt,
  ]);

  useEffect(() => {
    if (!accessToken || !enabled) return;
    const controller = new AbortController();
    const options = {
      q, location, typeId, page, size,
      attributes: Object.fromEntries(JSON.parse(attributeKey)),
    };

    const request = from && to
      ? getAvailableResources(accessToken, { ...options, from, to }, controller.signal)
      : getResources(accessToken, options, controller.signal);

    request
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
  }, [accessToken, q, location, typeId, from, to, attributeKey, page, size, requestKey, enabled]);

  const current = enabled && result?.key === requestKey ? result : null;

  return {
    resources: current?.data?.content ?? [],
    totalElements: current?.data?.totalElements ?? 0,
    totalPages: current?.data?.totalPages ?? 0,
    error: current?.error ?? null,
    isLoading: enabled && current === null,
    reload: () => setAttempt((value) => value + 1),
  };
}
