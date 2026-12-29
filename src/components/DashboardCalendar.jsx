import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import {
  Box,
  Card,
  CardContent,
  Typography,
  Stack,
  Paper,
  Chip,
  Alert,
  CircularProgress,
} from '@mui/material';

import EventCalendar from '@fullcalendar/mui/monarch/EventCalendar';
import plLocale from '@fullcalendar/react/locales/pl';

import '@fullcalendar/react/skeleton.css';
import '@fullcalendar/mui/monarch/theme.css';

const availableViews = ['dayGridMonth'];

const statusColors = {
  APPROVED: 'success',
  PENDING: 'warning',
};

function getDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function occursOnDay(reservation, dateKey) {
  const dayStart = new Date(`${dateKey}T00:00:00`);
  const dayEnd = new Date(dayStart);

  dayEnd.setDate(dayEnd.getDate() + 1);

  return (
    Date.parse(reservation.startAt) < dayEnd.getTime() &&
    Date.parse(reservation.endAt) > dayStart.getTime()
  );
}

export default function DashboardCalendar({
  reservations = [],
  isLoading = false,
  error = null,
}) {
  const { t, i18n } = useTranslation();

  const [initialDate] = useState(() => getDateKey(new Date()));
  const [selectedDate, setSelectedDate] = useState(initialDate);

  const isEnglish = i18n.resolvedLanguage === 'en';
  const locale = isEnglish ? 'en-GB' : 'pl-PL';

  const activeReservations = reservations.filter(
    (reservation) =>
      ['APPROVED', 'PENDING'].includes(reservation.status)
  );

  const dailyReservations = activeReservations
    .filter((reservation) => occursOnDay(reservation, selectedDate))
    .sort(
      (a, b) => Date.parse(a.startAt) - Date.parse(b.startAt)
    );

  const formattedDate = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date(`${selectedDate}T12:00:00`));

  const dateFormatter = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
  });

  const timeFormatter = new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
  });

  const formatReservationTime = (value) => {
    const date = new Date(value);

    return getDateKey(date) === selectedDate
      ? timeFormatter.format(date)
      : `${dateFormatter.format(date)}, ${timeFormatter.format(date)}`;
  };

  return (
    <Card variant="outlined">
      <CardContent>
        <Typography
          variant="h6"
          component="h2"
          fontWeight={700}
          sx={{ mb: 2 }}
        >
          {t('dashboard.dailySchedule')}
        </Typography>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns:
              'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
            gap: 2,
          }}
        >
          <Box
            sx={(theme) => ({
              minWidth: 0,

              '& .dashboard-reservation-day': {
                boxShadow: `inset 0 -3px 0 ${theme.palette.primary.main}`,
              },

              '& .dashboard-selected-day': {
                outline: `2px solid ${theme.palette.primary.main}`,
                outlineOffset: '-2px',
              },
            })}
          >
            <EventCalendar
              availableViews={availableViews}
              locale={isEnglish ? 'en' : plLocale}
              initialDate={initialDate}
              firstDay={1}
              height="auto"
              fixedWeekCount={false}
              showNonCurrentDates={false}
              dayHeaderFormat={{ weekday: 'short' }}
              navLinks
              navLinkDayClick={(date) =>
                setSelectedDate(getDateKey(date))
              }
              dateClick={(info) =>
                setSelectedDate(getDateKey(info.date))
              }
              dayCellClass={({ date }) => {
                const key = getDateKey(date);
                const classes = [];

                if (key === selectedDate) {
                  classes.push('dashboard-selected-day');
                }

                if (
                  activeReservations.some((reservation) =>
                    occursOnDay(reservation, key)
                  )
                ) {
                  classes.push('dashboard-reservation-day');
                }

                return classes;
              }}
            />
          </Box>

          <Stack spacing={1.5}>
            <Typography fontWeight={600}>
              {formattedDate}
            </Typography>

            {isLoading ? (
              <CircularProgress size={24} />
            ) : error ? (
              <Alert severity="warning">
                {t('myReservations.loadError')}
              </Alert>
            ) : dailyReservations.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                {t('dashboard.noReservations')}
              </Typography>
            ) : (
              dailyReservations.map((reservation) => (
                <Paper
                  key={reservation.id}
                  variant="outlined"
                  sx={{
                    p: 1.5,
                    borderLeft: '4px solid',
                    borderLeftColor:
                      `${statusColors[reservation.status]}.main`,
                  }}
                >
                  <Stack spacing={0.75}>
                    <Typography variant="caption" color="text.secondary">
                      {formatReservationTime(reservation.startAt)}
                      {' – '}
                      {formatReservationTime(reservation.endAt)}
                    </Typography>

                    <Typography fontWeight={600}>
                      {reservation.resource?.name}
                    </Typography>

                    <Typography variant="caption" color="text.secondary">
                      {reservation.resource?.location}
                    </Typography>

                    <Box>
                      <Chip
                        size="small"
                        variant="outlined"
                        color={statusColors[reservation.status]}
                        label={t(`status.${reservation.status.toLowerCase()}`)}
                      />
                    </Box>
                  </Stack>
                </Paper>
              ))
            )}
          </Stack>
        </Box>
      </CardContent>
    </Card>
  );
}