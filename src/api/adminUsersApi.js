import { apiRequest } from './apiClient';

const userPath = (id) => `/api/admin/users/${encodeURIComponent(id)}`;

export function setUserBlocked(token, id, blocked) {
  return apiRequest(`${userPath(id)}/${blocked ? 'block' : 'unblock'}`, token, {
    method: 'POST',
  });
}

export function getUserGroups(token, id, signal) {
  return apiRequest(`${userPath(id)}/groups`, token, { signal });
}

export function getAvailableGroups(token, signal) {
  return apiRequest('/api/admin/groups', token, { signal });
}

export function addUserGroup(token, id, path) {
  return apiRequest(`${userPath(id)}/groups`, token, {
    method: 'POST', body: JSON.stringify({ path }),
  });
}

export function removeUserGroup(token, id, path) {
  const params = new URLSearchParams({ path });
  return apiRequest(`${userPath(id)}/groups?${params}`, token, {
    method: 'DELETE',
  });
}

export function syncUsers(token) {
  return apiRequest('/api/admin/users/sync', token, { method: 'POST' });
}
