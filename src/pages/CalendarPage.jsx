import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  LinearProgress,
  Stack,
  Switch,
  Typography,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import AddOutlined from '@mui/icons-material/AddOutlined';

import EventCalendar from '@fullcalendar/mui/monarch/EventCalendar';
import plLocale from '@fullcalendar/react/locales/pl';
import CalendarIntegration from '../components/CalendarIntegration';

import '@fullcalendar/react/skeleton.css';
import '@fullcalendar/mui/monarch/theme.css';

import { useMyReservations } from '../hooks/useMyReservations';

const availableViews = ['dayGridMonth', 'timeGridWeek', 'timeGridDay'];
const activeStatuses = ['APPROVED', 'PENDING'];
const statusColors = {
  APPROVED: 'success',
  PENDING: 'warning',
  CANCELLED: 'error',
  REJECTED: 'error',
  NO_SHOW: 'error',
  CHECKED_IN: 'info',
  COMPLETED: 'info',
};

const timeFormat = { hour: '2-digit', minute: '2-digit', hour12: false };

export default function CalendarPage() {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const [range, setRange] = useState({});
  const [showHistory, setShowHistory] = useState(false);
  const [selectedId, setSelectedId] = useState(null);

  const { reservations, isLoading, error, reload } = useMyReservations(range);
  const isEnglish = i18n.resolvedLanguage === 'en';
  const dateFormatter = new Intl.DateTimeFormat(
    isEnglish ? 'en-GB' : 'pl-PL',
    { dateStyle: 'medium', timeStyle: 'short' }
  );

  const handleDatesSet = useCallback(({ start, end }) => {
    const from = start.toISOString();
    const to = end.toISOString();

    setRange((previous) =>
      previous.from === from && previous.to === to
        ? previous
        : { from, to }
    );
  }, []);

  const events = useMemo(() => reservations
    .filter((reservation) =>
      showHistory || activeStatuses.includes(reservation.status)
    )
    .map((reservation) => {
      const color = statusColors[reservation.status];
      const background = color
        ? theme.palette[color].main
        : theme.palette.grey[600];

      return {
        id: String(reservation.id),
        title: reservation.resource?.name || reservation.title || t('calendar.reservation'),
        start: reservation.startAt,
        end: reservation.endAt,
        backgroundColor: background,
        borderColor: background,
        textColor: theme.palette.getContrastText(background),
      };
    }), [reservations, showHistory, theme, t]);

  const selected = reservations.find(
    (reservation) => String(reservation.id) === selectedId
  );

  const statusLabel = (status) =>
    t(`status.${status.toLowerCase()}`, { defaultValue: status });

  return (
    <Stack spacing={3}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        alignItems={{ xs: 'stretch', sm: 'center' }}
        justifyContent="space-between"
        spacing={2}
      >
        <Box>
          <Typography variant="h4" component="h1" fontWeight={700}>
            {t('navigation.calendar')}
          </Typography>
          <Typography color="text.secondary">
            {t('calendar.description')}
          </Typography>
        </Box>

        <Button
          component={Link}
          to="/resources"
          variant="contained"
          startIcon={<AddOutlined />}
        >
          {t('dashboard.newReservation')}
        </Button>
      </Stack>

      {error && (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={reload}>
              {t('dashboard.retry')}
            </Button>
          }
        >
          {t('myReservations.loadError')}
        </Alert>
      )}

      <Card variant="outlined">
        <CardContent>
          <Stack spacing={2}>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              alignItems={{ xs: 'flex-start', sm: 'center' }}
              justifyContent="space-between"
              spacing={1}
            >
              <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
                <Chip size="small" color="success" label={statusLabel('APPROVED')} />
                <Chip size="small" color="warning" label={statusLabel('PENDING')} />
              </Stack>

              <FormControlLabel
                control={
                  <Switch
                    checked={showHistory}
                    onChange={(event) => {
                      setSelectedId(null);
                      setShowHistory(event.target.checked);
                    }}
                  />
                }
                label={t('calendar.showAllStatuses')}
              />
            </Stack>

            {isLoading && <LinearProgress aria-label={t('auth.loading')} />}

            <Box sx={{ minWidth: 0, overflowX: 'auto', '& .fc-event': { cursor: 'pointer' } }}>
              <EventCalendar
                availableViews={availableViews}
                locale={isEnglish ? 'en' : plLocale}
                firstDay={1}
                height="auto"
                fixedWeekCount={false}
                dayMaxEvents={3}
                allDaySlot={false}
                nowIndicator
                editable={false}
                eventTimeFormat={timeFormat}
                slotLabelFormat={timeFormat}
                events={events}
                datesSet={handleDatesSet}
                eventClick={({ event }) => setSelectedId(event.id)}
              />
            </Box>

            {!isLoading && !error && events.length === 0 && (
              <Typography variant="body2" color="text.secondary">
                {t('calendar.empty')}
              </Typography>
            )}
          </Stack>
        </CardContent>
      </Card>
      <CalendarIntegration />

      <Dialog
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        fullWidth
        maxWidth="sm"
      >
        {selected && (
          <>
            <DialogTitle>
              {selected.resource?.name || selected.title || t('calendar.reservation')}
            </DialogTitle>
            <DialogContent dividers>
              <Stack spacing={1.5}>
                {selected.title && (
                  <Typography>{selected.title}</Typography>
                )}
                {selected.resource?.location && (
                  <Typography color="text.secondary">
                    {selected.resource.location}
                  </Typography>
                )}
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    {t('calendar.start')}
                  </Typography>
                  <Typography>{dateFormatter.format(new Date(selected.startAt))}</Typography>
                </Box>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    {t('calendar.end')}
                  </Typography>
                  <Typography>{dateFormatter.format(new Date(selected.endAt))}</Typography>
                </Box>
                <Box>
                  <Chip
                    color={statusColors[selected.status] || 'default'}
                    label={statusLabel(selected.status)}
                    size="small"
                  />
                </Box>
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setSelectedId(null)}>
                {t('calendar.close')}
              </Button>
              <Button component={Link} to="/reservations" variant="contained">
                {t('navigation.reservations')}
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Stack>
  );
}
