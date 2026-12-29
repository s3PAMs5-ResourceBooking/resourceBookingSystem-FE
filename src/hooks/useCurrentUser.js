import { useEffect, useState } from 'react';
import { useAuth } from 'react-oidc-context';

import { getMe } from '../api/userApi';

export function useCurrentUser() {
  const { user } = useAuth();
  const accessToken = user?.access_token;

  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!accessToken) return;

    const controller = new AbortController();

    getMe(accessToken, controller.signal)
      .then((profile) => {
        if (!controller.signal.aborted) {
          setResult({ profile, error: null });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setResult({ profile: null, error });
        }
      });

    return () => controller.abort();
  }, [accessToken]);

  const profile = result?.profile ?? null;

  return {
    profile,
    error: result?.error ?? null,
    isLoading: Boolean(accessToken) && result === null,
    isAdmin: profile?.roles?.includes('ADMIN') ?? false,
  };
}