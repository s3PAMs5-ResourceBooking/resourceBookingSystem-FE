import { apiRequest } from './apiClient';

export function uploadResourcePhoto(
  accessToken,
  resourceId,
  file,
  signal
) {
  const formData = new FormData();

  formData.append('file', file);

  return apiRequest(
    `/api/admin/resources/${resourceId}/photos`,
    accessToken,
    {
      method: 'POST',
      body: formData,
      signal,
    }
  );
}

export function getResourcePhoto(
  accessToken,
  resourceId,
  photoId,
  signal
) {
  return apiRequest(
    `/api/resources/${resourceId}/photos/${photoId}`,
    accessToken,
    {
      headers: {
        Accept: 'image/*',
      },
      signal,
    }
  );
}

export function deleteResourcePhoto(
  accessToken,
  resourceId,
  photoId,
  signal
) {
  return apiRequest(
    `/api/admin/resources/${resourceId}/photos/${photoId}`,
    accessToken,
    {
      method: 'DELETE',
      signal,
    }
  );
}