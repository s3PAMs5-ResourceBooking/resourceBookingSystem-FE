import { useMemo, useState } from 'react';
import { useAuth } from 'react-oidc-context';
import { useTranslation } from 'react-i18next';

import {
  CoreAdminContext,
  useGetList,
} from 'react-admin';

import {
  Box,
  Stack,
  Typography,
  Card,
  CardContent,
  Chip,
  Alert,
  Button,
  CircularProgress,
  Pagination,
} from '@mui/material';

import { createDataProvider } from './dataProvider';
import ApprovalActions from './ApprovalActions';

function ApprovalsList() {
  const { t, i18n } = useTranslation();
  const [page, setPage] = useState(1);

  const perPage = 10;

  const {
    data = [],
    total = 0,
    isPending,
    error,
    refetch,
  } = useGetList(
    'approvals',
    {
      pagination: { page, perPage },
      filter: { status: 'PENDING' },
    },
    { retry: false }
  );

  const dateFormatter = new Intl.DateTimeFormat(
    i18n.resolvedLanguage,
    {
      dateStyle: 'medium',
      timeStyle: 'short',
    }
  );

  return (
    <Stack spacing={3}>
      <Typography variant="h4" component="h1" fontWeight={700}>
        {t('navigation.approvals')}
      </Typography>

      {isPending ? (
        <Box sx={{ display: 'grid', placeItems: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      ) : error ? (
        <Alert
          severity="error"
          action={
            <Button color="inherit" onClick={() => refetch()}>
              {t('auth.retry')}
            </Button>
          }
        >
          {t('approvals.loadError')}
          {error.status ? ` (${error.status})` : ''}
        </Alert>
      ) : (
        <>
          <Typography color="text.secondary">
            {t('approvals.total')}: {total}
          </Typography>

          {data.length === 0 && (
            <Alert severity="info">
              {t('approvals.empty')}
            </Alert>
          )}

          {data.map((reservation) => (
            <Card key={reservation.id} variant="outlined">
              <CardContent>
                <Stack spacing={1.5}>
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    sx={{
                      justifyContent: 'space-between',
                      alignItems: {
                        xs: 'flex-start',
                        sm: 'center',
                      },
                      gap: 1,
                    }}
                  >
                    <Typography variant="h6" fontWeight={600}>
                      {reservation.resource?.name}
                    </Typography>

                    <Chip
                      label={t('status.pending')}
                      color="warning"
                      variant="outlined"
                      size="small"
                    />
                  </Stack>

                  <Typography fontWeight={600}>
                    {reservation.title}
                  </Typography>

                  <Typography variant="body2">
                    {reservation.user?.firstName}{' '}
                    {reservation.user?.lastName}
                  </Typography>

                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ overflowWrap: 'anywhere' }}
                  >
                    {reservation.user?.email}
                  </Typography>

                  <Typography variant="body2">
                    {dateFormatter.format(
                      new Date(reservation.startAt)
                    )}
                    {' – '}
                    {dateFormatter.format(
                      new Date(reservation.endAt)
                    )}
                  </Typography>

                  <Typography variant="body2" color="text.secondary">
                    {reservation.resource?.location}
                  </Typography>
                  <ApprovalActions
  reservation={reservation}
  onSuccess={() => refetch()}
/>
                </Stack>
              </CardContent>
            </Card>
          ))}

          {total > perPage && (
            <Box sx={{ display: 'flex', justifyContent: 'center' }}>
              <Pagination
                count={Math.ceil(total / perPage)}
                page={page}
                onChange={(_, value) => setPage(value)}
                color="primary"
              />
            </Box>
          )}
        </>
      )}
    </Stack>
  );
}

export default function ApprovalsPage() {
  const { user } = useAuth();
  const accessToken = user?.access_token;

  const dataProvider = useMemo(
    () => createDataProvider(accessToken),
    [accessToken]
  );

  return (
    <CoreAdminContext dataProvider={dataProvider}>
      <ApprovalsList />
    </CoreAdminContext>
  );
}