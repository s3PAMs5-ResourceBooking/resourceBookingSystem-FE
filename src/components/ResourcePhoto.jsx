import { useEffect, useState } from 'react';
import { useAuth } from 'react-oidc-context';

import {
  Box,
  Skeleton,
} from '@mui/material';

import Inventory2Outlined from '@mui/icons-material/Inventory2Outlined';

import { getResourcePhoto } from '../api/resourcePhotosApi';

export default function ResourcePhoto({
  resource,
  photo,
  height = 160,
  borderRadius = 2,
}) {
  const { user } = useAuth();
  const accessToken = user?.access_token;

  const resourceId = resource?.id;
  const photoId = photo?.id ?? resource?.photos?.[0]?.id;

  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!accessToken || !resourceId || !photoId) return;

    const controller = new AbortController();
    let objectUrl;

    getResourcePhoto(
      accessToken,
      resourceId,
      photoId,
      controller.signal
    )
      .then((blob) => {
        if (controller.signal.aborted) return;

        objectUrl = URL.createObjectURL(blob);

        setResult({
          resourceId,
          photoId,
          url: objectUrl,
        });
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setResult({
            resourceId,
            photoId,
            url: null,
          });
        }
      });

    return () => {
      controller.abort();

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [accessToken, resourceId, photoId]);

  const current =
    result?.resourceId === resourceId &&
    result?.photoId === photoId
      ? result
      : null;

  if (photoId && resourceId && accessToken && !current) {
    return (
      <Skeleton
        variant="rounded"
        width="100%"
        height={height}
        sx={{ borderRadius }}
      />
    );
  }

  if (current?.url) {
    return (
      <Box
        component="img"
        src={current.url}
        alt={resource.name}
        onError={() =>
          setResult({ resourceId, photoId, url: null })
        }
        sx={{
          width: '100%',
          height,
          objectFit: 'cover',
          borderRadius,
          display: 'block',
        }}
      />
    );
  }

  return (
    <Box
      sx={{
        width: '100%',
        height,
        display: 'grid',
        placeItems: 'center',
        bgcolor: 'action.hover',
        color: 'primary.main',
        borderRadius,
      }}
    >
      <Inventory2Outlined fontSize="large" />
    </Box>
  );
}