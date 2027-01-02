import { apiRequest } from './apiClient';

function queryString(options) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(options)) {
    if (value != null && value !== '') params.set(key, String(value));
  }
  return params.toString();
}

function adminGet(path, token, options, signal) {
  const query = queryString(options);
  return apiRequest(`/api/admin/${path}${query ? `?${query}` : ''}`, token, { signal });
}

export async function getAdminStats(token, { from, to }, signal) {
  const options = { from, to };
  const [summary, utilization, heatmap] = await Promise.all([
    adminGet('stats/summary', token, options, signal),
    adminGet('stats/utilization', token, options, signal),
    adminGet('stats/heatmap', token, options, signal),
  ]);
  return { summary, utilization, heatmap };
}

export function getAuditLogs(token, options, signal) {
  return adminGet('audit-logs', token, options, signal);
}

export function getLoginEvents(token, options, signal) {
  return adminGet('login-events', token, options, signal);
}

export function getResourcePolicies(token, options, signal) {
  return adminGet('resources', token, options, signal);
}
