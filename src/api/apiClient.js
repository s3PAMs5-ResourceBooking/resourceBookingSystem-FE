const API_URL = import.meta.env.VITE_API_URL?.replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(status, problem = null) {
    super(`API error: ${status}`);

    this.name = 'ApiError';
    this.status = status;
    this.code = problem?.code ?? null;
    this.detail = problem?.detail ?? null;
    this.title = problem?.title ?? null;
    this.violations = problem?.violations ?? [];
  }
}

export async function apiRequest(path, accessToken, options = {}) {
  if (!API_URL) {
    throw new Error('Missing API configuration');
  }

  if (!accessToken) {
    throw new ApiError(401);
  }

  const headers = new Headers(options.headers);

  headers.set('Authorization', `Bearer ${accessToken}`);
  if (!headers.has('Accept')) {
  headers.set('Accept', 'application/json');
}

  if (options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const problem = await response.json().catch(() => null);

    throw new ApiError(response.status, problem);
  }

  if (response.status === 204) {
    return null;
  }
if (['image/*', 'text/calendar'].includes(headers.get('Accept'))) {
  return response.blob();
}
  return response.json();
}