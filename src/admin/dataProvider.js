import { apiRequest } from '../api/apiClient';

export function createDataProvider(accessToken) {
  return {
    supportAbortSignal: true,

    async getList(resource, params) {
      const { page = 1, perPage = 10 } = params.pagination ?? {};

      if (resource === 'resourceTypes') {
        const types = await apiRequest('/api/resource-types', accessToken, {
          signal: params.signal,
        });
        const q = String(params.filter?.q ?? '').trim().toLowerCase();
        const filtered = types.filter((type) =>
          !q || [type.name, type.code, type.description].some(
            (value) => String(value ?? '').toLowerCase().includes(q)
          )
        ).sort((a, b) => a.name.localeCompare(b.name));
        return {
          data: filtered.slice((page - 1) * perPage, page * perPage),
          total: filtered.length,
        };
      }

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
} else if (resource === 'users') {
  endpoint = '/api/admin/users';

  const { q } = params.filter ?? {};
  if (q) query.set('q', q);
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

    async create(resource, params) {
      if (resource !== 'resourceTypes') {
        throw new Error(`Unsupported resource: ${resource}`);
      }

      const response = await apiRequest('/api/admin/resource-types', accessToken, {
        method: 'POST',
        body: JSON.stringify(params.data),
      });
      return { data: response };
    },

    async update(resource, params) {
      const { id, data } = params;

      if (resource === 'resourceTypes') {
        const response = await apiRequest(
          `/api/admin/resource-types/${encodeURIComponent(id)}`,
          accessToken,
          { method: 'PUT', body: JSON.stringify(data) }
        );
        return { data: response };
      }

      if (resource !== 'approvals') {
        throw new Error(`Unsupported resource: ${resource}`);
      }

      if (data.status === 'APPROVED') {
        const response = await apiRequest(
          `/api/admin/reservations/${id}/approve`,
          accessToken,
          { method: 'POST' }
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

    async delete(resource, params) {
      if (resource !== 'resourceTypes') {
        throw new Error(`Unsupported resource: ${resource}`);
      }

      await apiRequest(
        `/api/admin/resource-types/${encodeURIComponent(params.id)}`,
        accessToken,
        { method: 'DELETE' }
      );

      return { data: params.previousData ?? { id: params.id } };
    },
  };
}
