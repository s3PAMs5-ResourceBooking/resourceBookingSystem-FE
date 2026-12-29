import { apiRequest } from './apiClient';

export function getResourceTypes(accessToken, signal) {
  return apiRequest(
    '/api/resource-types',
    accessToken,
    { signal }
  );
}