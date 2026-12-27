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
} from '@mui/material';

import EventCalendar from '@fullcalendar/mui/monarch/EventCalendar';
import plLocale from '@fullcalendar/react/locales/pl';

import '@fullcalendar/react/skeleton.css';
import '@fullcalendar/mui/monarch/theme.css';

import { mockReservations } from '../data/mockReservations';

const availableViews = ['dayGridMonth'];

const statusColors = {
  approved: 'success',
  pending: 'warning',
  waitlisted: 'info',
};

function getDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export default function DashboardCalendar() {
  const { t, i18n } = useTranslation();

  const [selectedDate, setSelectedDate] = useState('2026-12-28');

  const isEnglish = i18n.resolvedLanguage === 'en';

  const dailyReservations = mockReservations.filter(
    (reservation) => reservation.date === selectedDate
  );

  const formattedDate = new Intl.DateTimeFormat(
    isEnglish ? 'en-GB' : 'pl-PL',
    {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }
  ).format(new Date(`${selectedDate}T12:00:00`));

  return (
    <Card variant="outlined">
      <CardContent>
        <Typography variant="h6" component="h2" fontWeight={700} sx={{ mb: 2 }}>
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
              initialDate="2026-12-28"
              firstDay={1}
              height="auto"
              fixedWeekCount={false}
              showNonCurrentDates={false}
              dayHeaderFormat={{ weekday: 'short' }}
              navLinks
              navLinkDayClick={(date) => setSelectedDate(getDateKey(date))}
              dateClick={(info) => setSelectedDate(info.dateStr)}
              dayCellClass={({ date }) => {
                const key = getDateKey(date);
                const classes = [];

                if (key === selectedDate) {
                  classes.push('dashboard-selected-day');
                }

                if (mockReservations.some((item) => item.date === key)) {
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

            {dailyReservations.length === 0 && (
              <Typography variant="body2" color="text.secondary">
                {t('dashboard.noReservations')}
              </Typography>
            )}

            {dailyReservations.map((reservation) => (
              <Paper
                key={reservation.id}
                variant="outlined"
                sx={{
                  p: 1.5,
                  borderLeft: '4px solid',
                  borderLeftColor: `${statusColors[reservation.status]}.main`,
                }}
              >
                <Stack spacing={0.75}>
                  <Typography variant="caption" color="text.secondary">
                    {reservation.startTime}–{reservation.endTime}
                  </Typography>

                  <Typography fontWeight={600}>
                    {reservation.name}
                  </Typography>

                  <Typography variant="caption" color="text.secondary">
                    {reservation.location}
                  </Typography>

                  <Box>
                    <Chip
                      size="small"
                      variant="outlined"
                      color={statusColors[reservation.status]}
                      label={t(`status.${reservation.status}`)}
                    />
                  </Box>
                </Stack>
              </Paper>
            ))}
          </Stack>
        </Box>
      </CardContent>
    </Card>
  );
}