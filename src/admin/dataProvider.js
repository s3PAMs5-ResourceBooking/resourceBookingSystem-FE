import { apiRequest } from '../api/apiClient';

export function createDataProvider(accessToken) {
  return {
    supportAbortSignal: true,

    async getList(resource, params) {
      const { page = 1, perPage = 10 } = params.pagination ?? {};

      const query = new URLSearchParams({
        page: String(page - 1),
        size: String(perPage),
      });

      let endpoint;

      if (resource === 'approvals') {
        endpoint = '/api/admin/reservations';
        query.set('status', 'PENDING');
      } else if (resource === 'resources') {
        endpoint = '/api/admin/resources';

        const { q, location, typeId } = params.filter ?? {};

        if (q) query.set('q', q);
        if (location) query.set('location', location);
        if (typeId) query.set('typeId', typeId);
      } else {
        throw new Error(`Unsupported resource: ${resource}`);
      }

      const response = await apiRequest(
        `${endpoint}?${query}`,
        accessToken,
        { signal: params.signal }
      );

      return {
        data: response.content,
        total: response.totalElements,
      };
    },

    async update(resource, params) {
      if (resource !== 'approvals') {
        throw new Error(`Unsupported resource: ${resource}`);
      }

      const { id, data } = params;

      if (data.status === 'APPROVED') {
        const response = await apiRequest(
          `/api/admin/reservations/${id}/approve`,
          accessToken,
          {
            method: 'POST',
          }
        );

        return { data: response };
      }

      if (data.status === 'REJECTED') {
        const reason = data.reason?.trim();

        if (!reason) {
          throw new Error('Rejection reason is required');
        }

        const response = await apiRequest(
          `/api/admin/reservations/${id}/reject`,
          accessToken,
          {
            method: 'POST',
            body: JSON.stringify({ reason }),
          }
        );

        return { data: response };
      }

      throw new Error('Unsupported reservation status');
    },
  };
}