import { useState } from 'react';
import { useAuth } from 'react-oidc-context';
import { useTranslation } from 'react-i18next';
import {
  Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
  MenuItem, Stack, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, TextField, Typography,
} from '@mui/material';
import { previewReservationSeries, createReservationSeries } from '../api/reservationsApi';

const frequencies = [
  ['DAILY', 'Codziennie', 'Daily'],
  ['WEEKLY', 'Co tydzień', 'Weekly'],
  ['MONTHLY', 'Co miesiąc', 'Monthly'],
];

const defaultForm = {
  title: '',
  startAt: '',
  endAt: '',
  frequency: 'WEEKLY',
  interval: '1',
  endMode: 'count',
  count: '4',
  until: '',
};

function buildSeriesRequest(resourceId, form) {
  const title = form.title.trim();
  const start = new Date(form.startAt);
  const end = new Date(form.endAt);
  const durationMin = (end - start) / 60000;

  if (!title || title.length > 200 || !Number.isFinite(start.getTime()) ||
      !Number.isFinite(end.getTime()) || start.getTime() <= Date.now() ||
      !Number.isInteger(durationMin) || durationMin <= 0 ||
      durationMin > 2147483647) {
    return { error: 'dates' };
  }

  const interval = Number(form.interval);
  if (!frequencies.some(([freq]) => freq === form.frequency) ||
      !Number.isInteger(interval) || interval < 1 || interval > 366) {
    return { error: 'interval' };
  }

  let rrule = `FREQ=${form.frequency};INTERVAL=${interval}`;
  if (form.endMode === 'count') {
    const count = Number(form.count);
    if (!Number.isInteger(count) || count < 1 || count > 366) return { error: 'count' };
    rrule += `;COUNT=${count}`;
  } else {
    const until = new Date(`${form.until}T23:59:59`);
    if (!form.until || !Number.isFinite(until.getTime()) ||
        until < start || until - start > 366 * 86400000) {
      return { error: 'until' };
    }
    const utc = until.toISOString().slice(0, 19).replace(/[-:]/g, '') + 'Z';
    rrule += `;UNTIL=${utc}`;
  }

  return { payload: { resourceId, firstStartAt: start.toISOString(), durationMin, rrule, title } };
}

export default function ReservationSeriesDialog({
  resourceId, initialValues, onOccupancyChange, disabled = false,
}) {
  const { user } = useAuth();
  const { t, i18n } = useTranslation();
  const en = i18n.resolvedLanguage?.startsWith('en');
  const tr = (pl, english) => en ? english : pl;
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(defaultForm);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [uncertain, setUncertain] = useState(false);

  const close = () => {
    if (!busy) setOpen(false);
  };

  const start = () => {
    setForm({ ...defaultForm, ...initialValues });
    setPreview(null);
    setError('');
    setUncertain(false);
    setFeedback(null);
    setOpen(true);
  };

  const change = (field) => (event) => {
    const value = event.target.value;
    setForm((old) => ({ ...old, [field]: value }));
    setPreview(null);
    setError('');
  };

  const errors = {
    dates: tr('Podaj poprawny tytuł i przyszły termin, którego koniec jest późniejszy od początku.',
      'Enter a valid title and future time range with the end later than the start.'),
    interval: tr('Podaj poprawny odstęp powtarzania.', 'Enter a valid recurrence interval.'),
    count: tr('Podaj dodatnią liczbę wystąpień, nie większą niż 366.', 'Enter a positive occurrence count, no greater than 366.'),
    until: tr('Wybierz datę zakończenia nie późniejszą niż rok od rozpoczęcia.',
      'Choose an end date within one year of the start.'),
  };

  const previewSeries = async (event) => {
    event.preventDefault();
    if (busy || uncertain) return;
    setPreview(null);
    setError('');
    const request = buildSeriesRequest(resourceId, form);
    if (request.error) {
      setError(errors[request.error]);
      return;
    }

    setBusy('preview');
    try {
      const occurrences = await previewReservationSeries(user?.access_token, request.payload);
      const countMismatch = form.endMode === 'count' && occurrences.length !== Number(form.count);
      setPreview({ payload: request.payload, occurrences, countMismatch });
    } catch (problem) {
      setError(problem.status && problem.status < 500 && problem.detail
        ? problem.detail : tr('Nie udało się sprawdzić terminów serii.', 'Could not preview series.'));
    } finally {
      setBusy('');
    }
  };

  const occurrences = preview?.occurrences ?? [];
  const ready = Boolean(preview && occurrences.length && !preview.countMismatch &&
    occurrences.every((item) => item.status === 'AVAILABLE'));

  const createSeries = async () => {
    if (!ready || busy || uncertain) return;
    setBusy('save');
    setError('');
    try {
      const result = await createReservationSeries(user?.access_token, preview.payload);
      const count = result.reservations?.length ?? occurrences.length;
      const pending = result.reservations?.some((item) => item.status === 'PENDING');
      setFeedback({ severity: 'success', message: tr(
        `Utworzono serię: ${count} rezerwacji.${pending ? ' Oczekują na akceptację.' : ''}`,
        `Created series: ${count} reservations.${pending ? ' Pending approval.' : ''}`
      ) });
      setOpen(false);
      onOccupancyChange?.();
    } catch (problem) {
      setPreview(null);
      const unknown = !problem.status || problem.status >= 500;
      setUncertain(unknown);
      if (unknown) {
        const message = tr(
          'Zapis serii nie został potwierdzony. Sprawdź Moje rezerwacje przed ponowną próbą.',
          'Series save could not be confirmed. Check My reservations before retrying.'
        );
        setError(message);
        setFeedback({ severity: 'warning', message });
        onOccupancyChange?.();
      } else {
        setError(problem.detail || tr(
          'Nie udało się utworzyć serii. Sprawdź ponownie terminy.',
          'Could not create series. Preview the dates again.'
        ));
      }
    } finally {
      setBusy('');
    }
  };

  const date = (value) => new Intl.DateTimeFormat(en ? 'en-GB' : 'pl-PL', {
    dateStyle: 'medium', timeStyle: 'short',
  }).format(new Date(value));

  const statuses = {
    AVAILABLE: [tr('Dostępny', 'Available'), 'success'],
    CONFLICT: [tr('Konflikt', 'Conflict'), 'error'],
    POLICY_VIOLATION: [tr('Naruszenie reguł', 'Policy violation'), 'warning'],
  };

  const violationText = (value) => {
    const known = {
      OUTSIDE_AVAILABILITY_WINDOW: tr('Poza godzinami dostępności', 'Outside availability hours'),
      MAX_DURATION_EXCEEDED: tr('Przekroczono maksymalny czas', 'Maximum duration exceeded'),
      MIN_ADVANCE_VIOLATED: tr('Zbyt krótkie wyprzedzenie', 'Minimum notice not met'),
      RESERVATION_CONFLICT: tr('Termin zajęty', 'Occupied slot'),
      GROUP_ACCESS_DENIED: tr('Brak uprawnień', 'Access denied'),
    };
    return Object.hasOwn(known, value) ? known[value] : value;
  };

  return (
    <Stack spacing={1} sx={{ mt: 2 }}>
      {feedback && <Alert severity={feedback.severity}>{feedback.message}</Alert>}
      <Button variant="outlined" fullWidth disabled={disabled} onClick={start}>
        {tr('Rezerwacja cykliczna', 'Recurring reservation')}
      </Button>

      <Dialog open={open} onClose={close} fullWidth maxWidth="md"
        slotProps={{ paper: { component: 'form', onSubmit: previewSeries } }}>
        <DialogTitle>{tr('Nowa rezerwacja cykliczna', 'New recurring reservation')}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField label={t('reservationForm.title')} value={form.title}
              onChange={change('title')} required fullWidth disabled={Boolean(busy) || uncertain}
              slotProps={{ htmlInput: { maxLength: 200 } }} />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField label={t('reservationForm.startAt')} value={form.startAt} type="datetime-local"
                onChange={change('startAt')} required fullWidth disabled={Boolean(busy) || uncertain}
                slotProps={{ inputLabel: { shrink: true } }} />
              <TextField label={t('reservationForm.endAt')} value={form.endAt} type="datetime-local"
                onChange={change('endAt')} required fullWidth disabled={Boolean(busy) || uncertain}
                slotProps={{ inputLabel: { shrink: true } }} />
            </Stack>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField select label={tr('Powtarzanie', 'Recurrence')} value={form.frequency}
                onChange={change('frequency')} fullWidth disabled={Boolean(busy) || uncertain}>
                {frequencies.map(([value, pl, english]) => (
                  <MenuItem key={value} value={value}>{tr(pl, english)}</MenuItem>
                ))}
              </TextField>
              <TextField type="number" label={tr('Co ile okresów', 'Every N periods')}
                value={form.interval} onChange={change('interval')} fullWidth required
                disabled={Boolean(busy) || uncertain}
                slotProps={{ htmlInput: { min: 1, max: 366, step: 1 } }} />
            </Stack>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField select fullWidth label={tr('Zakończenie serii', 'End recurrence')}
                value={form.endMode} onChange={change('endMode')} disabled={Boolean(busy) || uncertain}>
                <MenuItem value="count">{tr('Po liczbie wystąpień', 'After number of occurrences')}</MenuItem>
                <MenuItem value="until">{tr('W wybranym dniu', 'On a selected date')}</MenuItem>
              </TextField>
              {form.endMode === 'count' ? (
                <TextField key="count" type="number" label={tr('Liczba wystąpień', 'Occurrences')}
                  value={form.count} onChange={change('count')} fullWidth required
                  disabled={Boolean(busy) || uncertain}
                  slotProps={{ htmlInput: { min: 1, max: 366, step: 1 } }} />
              ) : (
                <TextField key="until" type="date" label={tr('Data końcowa (włącznie)', 'End date (inclusive)')}
                  value={form.until} onChange={change('until')} fullWidth required
                  disabled={Boolean(busy) || uncertain}
                  slotProps={{ inputLabel: { shrink: true } }} />
              )}
            </Stack>
            <Typography variant="caption" color="text.secondary">
              {tr('Sprawdź wszystkie wystąpienia przed zapisaniem. Seria może obejmować najwyżej rok.',
                'Review all occurrences before saving. A series can cover at most one year.')}
            </Typography>

            {error && <Alert severity="error">{error}</Alert>}
            {preview && (
              <Stack spacing={1.5}>
                <Typography variant="h6">
                  {tr('Podgląd terminów', 'Occurrence preview')} ({occurrences.length})
                </Typography>
                {preview.countMismatch ? (
                  <Alert severity="warning">
                    {tr('W granicach roku nie udało się wyznaczyć żądanej liczby wystąpień. Zmień ustawienia.',
                      'The requested occurrence count does not fit within one year. Change recurrence settings.')}
                  </Alert>
                ) : <Alert severity={ready ? 'success' : 'warning'}>
                  {ready
                    ? tr('Wszystkie terminy są dostępne. Możesz zatwierdzić serię.', 'All dates are available. You can confirm the series.')
                    : tr('Przynajmniej jeden termin jest niedostępny. Zmień ustawienia i ponów podgląd.', 'At least one date is unavailable. Adjust settings and preview again.')}
                </Alert>}
                <TableContainer sx={{ maxHeight: 350 }}>
                  <Table size="small" stickyHeader sx={{ minWidth: 460 }}>
                    <TableHead><TableRow>
                      <TableCell>{tr('Od', 'From')}</TableCell>
                      <TableCell>{tr('Do', 'To')}</TableCell>
                      <TableCell>{tr('Status', 'Status')}</TableCell>
                    </TableRow></TableHead>
                    <TableBody>{occurrences.map((item, index) => {
                      const status = statuses[item.status] ?? [item.status, 'default'];
                      return (
                        <TableRow key={`${item.index}-${index}`}>
                          <TableCell>{date(item.startAt)}</TableCell>
                          <TableCell>{date(item.endAt)}</TableCell>
                          <TableCell>
                            <Chip size="small" color={status[1]} variant="outlined" label={status[0]} />
                            {(item.violations ?? []).map((violation, i) => <Box key={i} sx={{ mt: 0.5 }}>
                              <Typography variant="caption">{violationText(violation)}</Typography>
                            </Box>)}
                          </TableCell>
                        </TableRow>
                      );
                    })}</TableBody>
                  </Table>
                </TableContainer>
              </Stack>
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ flexWrap: 'wrap', gap: 1 }}>
          <Button type="button" onClick={close} disabled={Boolean(busy)}>{tr('Zamknij', 'Close')}</Button>
          <Button type="submit" variant="outlined" disabled={Boolean(busy) || uncertain}>
            {busy === 'preview' ? tr('Sprawdzanie…', 'Checking…') : tr('Sprawdź terminy', 'Preview dates')}
          </Button>
          <Button type="button" variant="contained" disabled={!ready || Boolean(busy) || uncertain} onClick={createSeries}>
            {busy === 'save' ? tr('Zapisywanie…', 'Saving…') : tr('Zatwierdź serię', 'Confirm series')}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
