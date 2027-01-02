import { apiRequest } from './apiClient';

export function validSearchRange(from, to) {
  if (!from && !to) return true;
  return Boolean(from && to &&
    Number.isFinite(Date.parse(from)) && Number.isFinite(Date.parse(to)) &&
    Date.parse(from) < Date.parse(to));
}


function resourceParams({ q = '', location = '', typeId = '', page = 0,
  size = 12, attributes = {} } = {}) {
  const params = new URLSearchParams({ page: String(page), size: String(size) });
  if (q.trim()) params.set('q', q.trim());
  if (location.trim()) params.set('location', location.trim());
  if (typeId) params.set('typeId', typeId);
  for (const [key, value] of Object.entries(attributes)) {
    if (/^attr\.[a-zA-Z][a-zA-Z0-9_]{0,49}(?:\.(eq|ne|gt|gte|lt|lte|like))?$/.test(key) &&
        value != null && String(value).trim() !== '') {
      params.set(key, String(value).trim());
    }
  }
  return params;
}

export function getResources(accessToken, options = {}, signal) {
  return apiRequest(
    `/api/resources?${resourceParams(options)}`,
    accessToken,
    { signal }
  );
}

export function getResource(accessToken, id, signal) {
  return apiRequest(
    `/api/resources/${encodeURIComponent(id)}`,
    accessToken,
    { signal }
  );
}

export function getResourceOccupancy(accessToken, id, from, to, signal) {
  const params = new URLSearchParams({ from, to });
  return apiRequest(
    `/api/resources/${encodeURIComponent(id)}/occupancy?${params}`,
    accessToken,
    { signal }
  );
}

export function getAvailableResources(
  accessToken,
  { from, to, size = 3, ...options },
  signal
) {
  const params = resourceParams({ ...options, size });
  params.set('from', from);
  params.set('to', to);
  return apiRequest(`/api/resources/available?${params}`, accessToken, { signal });
}
