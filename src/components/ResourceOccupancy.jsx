import { useEffect, useState } from 'react';
import { useAuth } from 'react-oidc-context';
import { useTranslation } from 'react-i18next';
import {
  Alert, Box, Button, Card, CardContent, Chip, CircularProgress,
  Paper, Stack, TextField, Typography,
} from '@mui/material';
import { getResourceOccupancy } from '../api/resourcesApi';

function getDayKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function dayRange(day) {
  if (!day) {
  const start = new Date();
  const end = new Date(start);

  end.setDate(end.getDate() + 30);

  return {
    from: start.toISOString(),
    to: end.toISOString(),
  };
}
  const start = new Date(`${day}T00:00:00`);
  if (!Number.isFinite(start.getTime())) return null;
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { from: start.toISOString(), to: end.toISOString() };
}

export default function ResourceOccupancy({ resourceId, revision = 0 }) {
  const { user } = useAuth();
  const { i18n } = useTranslation();
  const token = user?.access_token;
  const en = i18n.resolvedLanguage?.startsWith('en');
  const tr = (pl, english) => en ? english : pl;

 const [day, setDay] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);
  const requestKey = JSON.stringify([resourceId, day, attempt, revision]);

  useEffect(() => {
    const range = dayRange(day);
    if (!token || !range) return;
    const controller = new AbortController();
    getResourceOccupancy(token, resourceId, range.from, range.to, controller.signal)
      .then((slots) => {
        if (!controller.signal.aborted) {
          setResult({ key: requestKey, slots, error: null });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setResult({ key: requestKey, slots: null, error });
        }
      });
    return () => controller.abort();
  }, [token, resourceId, day, requestKey]);

  const current = result?.key === requestKey ? result : null;
  const slots = [...(current?.slots ?? [])]
  
    .sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt));
    const visibleSlots = day ? slots : slots.slice(0, 5);
  const locale = en ? 'en-GB' : 'pl-PL';
  const dateFormatter = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
  const timeFormatter = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' });
  const formatSlotTime = (value) => {
    const date = new Date(value);
    return getDayKey(date) === day ? timeFormatter.format(date) : dateFormatter.format(date);
  };
  const retry = () => setAttempt((value) => value + 1);

  return (
    <Card variant="outlined">
      <CardContent>
        <Stack spacing={2}>
          <Typography variant="h6" component="h2" fontWeight={700}>
            {tr('Harmonogram zajętości', 'Occupancy schedule')}
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
            <TextField type="date" label={tr('Wybierz dzień', 'Select day')}
              value={day} fullWidth size="small"
              slotProps={{ inputLabel: { shrink: true } }}
              onChange={(event) => {
                if (dayRange(event.target.value)) setDay(event.target.value);
              }} />
            <Button variant="outlined" onClick={retry} disabled={!current}>
              {tr('Odśwież', 'Refresh')}
            </Button>
          </Stack>
          {day ? (
  <Button size="small" onClick={() => setDay('')}>
    {tr('Pokaż najbliższe terminy', 'Show upcoming slots')}
  </Button>
) : (
  <Typography variant="caption" color="text.secondary">
    {tr(
      'Do 5 najbliższych zajętych terminów w ciągu 30 dni',
      'Up to 5 upcoming occupied slots within 30 days'
    )}
  </Typography>
)}
          {!current ? (
            <Box sx={{ display: 'grid', placeItems: 'center', p: 2 }}>
              <CircularProgress size={24} />
            </Box>
          ) : current.error ? (
            <Alert severity="warning" action={<Button color="inherit" size="small"
              onClick={retry}>{tr('Ponów', 'Retry')}</Button>}>
              {tr('Nie udało się pobrać zajętych terminów.', 'Could not load occupied time slots.')}
            </Alert>
         ) : slots.length === 0 ? (
  <Typography variant="body2" color="text.secondary">
    {day
      ? tr('Brak zajętych terminów w tym dniu.',
           'No occupied time slots on this day.')
      : tr('Brak zajętych terminów w ciągu najbliższych 30 dni.',
           'No occupied slots within the next 30 days.')}
  </Typography>
) : (
           visibleSlots.map((slot, index) => (
              <Paper key={`${slot.startAt}-${slot.endAt}-${index}`} variant="outlined"
                sx={{ p: 1.5, borderLeft: '4px solid',
                  borderLeftColor: slot.status === 'PENDING' ? 'warning.main' : 'primary.main' }}>
                <Stack spacing={0.75} alignItems="flex-start">
                  <Typography fontWeight={600}>
                    {formatSlotTime(slot.startAt)} – {formatSlotTime(slot.endAt)}
                  </Typography>
                  <Chip size="small" variant="outlined"
                    color={slot.status === 'PENDING' ? 'warning' : 'primary'}
                    label={slot.status === 'PENDING'
                      ? tr('Oczekuje na akceptację', 'Pending approval')
                      : tr('Zajęty termin', 'Occupied slot')} />
                  {slot.mine && <Typography variant="caption" color="text.secondary">
                    {tr('Twoja rezerwacja', 'Your reservation')}
                  </Typography>}
                </Stack>
              </Paper>
            ))
          )}
          <Typography variant="caption" color="text.secondary">
            {tr('Brak rezerwacji nie gwarantuje dostępności – obowiązują również reguły zasobu.',
                'An empty schedule does not guarantee availability; resource rules also apply.')}
          </Typography>
        </Stack>
      </CardContent>
    </Card>
  );
}
