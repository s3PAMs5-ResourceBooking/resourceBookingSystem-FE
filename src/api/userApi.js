import { apiRequest } from './apiClient';

export function getMe(accessToken, signal) {
  return apiRequest('/api/me', accessToken, { signal });
}