import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from 'react-oidc-context';
import { useTranslation } from 'react-i18next';

import {
  Box,
  Stack,
  Typography,
  Card,
  CardContent,
  Chip,
  Button,
  Alert,
  CircularProgress,
} from '@mui/material';

import ArrowBackOutlined from '@mui/icons-material/ArrowBackOutlined';

import { getResource } from '../api/resourcesApi';
import ReservationForm from '../components/ReservationForm';

export default function ResourceDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { t } = useTranslation();

  const accessToken = user?.access_token;

  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!accessToken) return;

    const controller = new AbortController();

    getResource(accessToken, id, controller.signal)
      .then((resource) => {
        if (!controller.signal.aborted) {
          setResult({ id, resource, error: null });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setResult({ id, resource: null, error });
        }
      });

    return () => controller.abort();
  }, [accessToken, id]);

  const current = result?.id === id ? result : null;
  const resource = current?.resource;

  return (
    <Stack spacing={3}>
      <Box>
        <Button
          component={Link}
          to="/resources"
          startIcon={<ArrowBackOutlined />}
        >
          {t('resources.back')}
        </Button>
      </Box>

      {!current ? (
        <Box sx={{ display: 'grid', placeItems: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      ) : current.error ? (
        <Alert severity="error">
          {t('resources.detailError')}
          {current.error.status ? ` (${current.error.status})` : ''}
        </Alert>
      ) : resource ? (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr',
              lg: '3fr 2fr',
            },
            gap: 3,
            alignItems: 'start',
          }}
        >
          <Card variant="outlined">
            <CardContent>
              <Stack spacing={2}>
                <Typography variant="h4" component="h1" fontWeight={700}>
                  {resource.name}
                </Typography>

                <Typography color="text.secondary">
                  {resource.type?.name}
                </Typography>

                <Typography>
                  {resource.location}
                </Typography>

                <Typography>
                  {resource.description}
                </Typography>

                {resource.requiresApproval && (
                  <Chip
                    color="warning"
                    label={t('resources.requiresApproval')}
                  />
                )}

                {resource.checkInRequired && (
                  <Chip
                    variant="outlined"
                    label={t('resources.checkInRequired')}
                  />
                )}
              </Stack>
            </CardContent>
          </Card>

          {resource.active === false ? (
            <Alert severity="warning">
              {t('resources.inactive')}
            </Alert>
          ) : (
           <ReservationForm
  resourceId={resource.id}
  minAdvanceMin={resource.minAdvanceMin}
  maxDurationMin={resource.maxDurationMin}
/>
          )}
        </Box>
      ) : null}
    </Stack>
  );
}