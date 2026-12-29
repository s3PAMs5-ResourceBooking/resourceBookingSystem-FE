import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import {
  Box,
  Card,
  CardContent,
  Typography,
  Stack,
  Chip,
  Button,
  Divider,
  CircularProgress,
  Alert,
} from '@mui/material';

import EventNoteOutlined from '@mui/icons-material/EventNoteOutlined';

const statusColors = {
  APPROVED: 'success',
  PENDING: 'warning',
};

export default function UpcomingReservations({
  reservations = [],
  isLoading = false,
  error = null,
}) {
  const { t, i18n } = useTranslation();

  const locale = i18n.resolvedLanguage === 'en'
    ? 'en-GB'
    : 'pl-PL';

  const dateFormatter = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
  });

  const timeFormatter = new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <Card variant="outlined">
      <CardContent>
        <Stack spacing={2}>
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 1,
            }}
          >
            <Typography variant="h6" component="h2" fontWeight={700}>
              {t('dashboard.upcomingReservations')}
            </Typography>

            <Button component={Link} to="/reservations" size="small">
              {t('common.seeAll')}
            </Button>
          </Box>

          {isLoading ? (
            <Box sx={{ display: 'grid', placeItems: 'center', py: 2 }}>
              <CircularProgress size={24} />
            </Box>
          ) : error ? (
            <Alert severity="warning">
              {t('myReservations.loadError')}
            </Alert>
          ) : reservations.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              {t('dashboard.noUpcomingReservations')}
            </Typography>
          ) : (
            <Stack spacing={2} divider={<Divider flexItem />}>
              {reservations.map((reservation) => {
                const start = new Date(reservation.startAt);
                const end = new Date(reservation.endAt);

                const sameDay =
                  start.toDateString() === end.toDateString();

                return (
                  <Stack
                    key={reservation.id}
                    direction="row"
                    spacing={1.5}
                    alignItems="center"
                  >
                    <Box
                      sx={{
                        width: 52,
                        height: 52,
                        flexShrink: 0,
                        bgcolor: 'action.hover',
                        color: 'primary.main',
                        borderRadius: 1,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <EventNoteOutlined />
                    </Box>

                    <Box
                      sx={{
                        flex: 1,
                        minWidth: 0,
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        gap: 1,
                      }}
                    >
                      <Box sx={{ flex: '1 1 150px' }}>
                        <Typography fontWeight={600}>
                          {reservation.resource?.name}
                        </Typography>

                        <Typography variant="body2" color="text.secondary">
                          {dateFormatter.format(start)}
                          {', '}
                          {timeFormatter.format(start)}
                          {' – '}
                          {!sameDay && `${dateFormatter.format(end)}, `}
                          {timeFormatter.format(end)}
                        </Typography>

                        <Typography variant="caption" color="text.secondary">
                          {reservation.resource?.location}
                        </Typography>
                      </Box>

                      <Chip
                        label={t(`status.${reservation.status.toLowerCase()}`)}
                        color={statusColors[reservation.status] ?? 'default'}
                        variant="outlined"
                        size="small"
                      />
                    </Box>
                  </Stack>
                );
              })}
            </Stack>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}