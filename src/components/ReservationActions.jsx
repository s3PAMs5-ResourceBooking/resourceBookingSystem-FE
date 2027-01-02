import { useEffect, useState } from 'react';
import { useAuth } from 'react-oidc-context';
import { useTranslation } from 'react-i18next';
import {
  Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle,
  Stack, TextField, Typography,
} from '@mui/material';
import { updateReservation, checkInReservation } from '../api/reservationsApi';

const CHECK_IN_WINDOW_MS = 15 * 60 * 1000;

function localDateTime(value) {
  const date = new Date(value);
  const two = (number) => String(number).padStart(2, '0');
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}T${two(date.getHours())}:${two(date.getMinutes())}`;
}

function initialForm(reservation) {
  return {
    title: reservation.title,
    startAt: localDateTime(reservation.startAt),
    endAt: localDateTime(reservation.endAt),
  };
}

function toPayload(form, reservation, originalForm) {
  const start = form.startAt === originalForm.startAt
    ? new Date(reservation.startAt) : new Date(form.startAt);
  const end = form.endAt === originalForm.endAt
    ? new Date(reservation.endAt) : new Date(form.endAt);
  if (!form.title.trim() || form.title.trim().length > 200 ||
      !Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) ||
      start <= new Date() || end <= start || !Number.isInteger(reservation.version)) {
    return null;
  }
  return {
    title: form.title.trim(),
    startAt: start.toISOString(),
    endAt: end.toISOString(),
    version: reservation.version,
  };
}

export default function ReservationActions({ reservation, onChange, onFeedback }) {
  const { user } = useAuth();
  const { t, i18n } = useTranslation();
  const en = i18n.resolvedLanguage?.startsWith('en');
  const tr = (pl, english) => en ? english : pl;
  const [now, setNow] = useState(Date.now);
  const [snapshot, setSnapshot] = useState(null);
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [mustRefresh, setMustRefresh] = useState(false);
  const start = Date.parse(reservation.startAt);
  const active = ['PENDING', 'APPROVED'].includes(reservation.status);
  const checkedIn = Boolean(reservation.checkedInAt);
  const needsCheckIn = reservation.status === 'APPROVED' && reservation.checkInRequired && !checkedIn;
  const checkInOpens = start - CHECK_IN_WINDOW_MS;
  const checkInCloses = start + CHECK_IN_WINDOW_MS;
  const checkInAvailable = needsCheckIn && now >= checkInOpens &&
    now <= checkInCloses && now < Date.parse(reservation.endAt);

  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(timer);
  }, [active]);

  const formatDate = (value) => new Intl.DateTimeFormat(en ? 'en-GB' : 'pl-PL', {
    dateStyle: 'medium', timeStyle: 'short',
  }).format(new Date(value));

  const openEdit = () => {
    setSnapshot(reservation);
    setForm(initialForm(reservation));
    setError('');
    setMustRefresh(false);
  };

  const closeEdit = () => {
    if (busy) return;
    setSnapshot(null);
    if (mustRefresh) onChange();
  };

  const submitEdit = async (event) => {
    event.preventDefault();
    if (busy || mustRefresh || !snapshot || !form) return;
    const payload = toPayload(form, snapshot, initialForm(snapshot));

    if (!payload) {
      setError(tr(
        'Podaj poprawny tytuł i przyszły termin zakończony po rozpoczęciu. W razie potrzeby odśwież listę.',
        'Enter a valid title and a future time range with the end later than the start. Refresh the list if needed.'
      ));
      return;
    }
    setBusy(true);
    setError('');
    try {
      const updated = await updateReservation(user?.access_token, snapshot.id, payload);
      setSnapshot(null);
      onFeedback({
        severity: 'success',
        message: updated.status === 'PENDING'
          ? tr('Zapisano rezerwację. Oczekuje na akceptację.', 'Reservation saved. Pending approval.')
          : tr('Zapisano zmiany rezerwacji.', 'Reservation updated.'),
      });
      onChange();
    } catch (problem) {
      const uncertain = !problem.status || problem.status >= 500;
      const conflict = problem.code === 'CONCURRENT_MODIFICATION' ||
        (problem.status === 409 && !['RESERVATION_CONFLICT', 'SLOT_HELD_FOR_WAITLIST'].includes(problem.code));
      setMustRefresh(conflict || uncertain);
      if (conflict || uncertain) {
        setError(tr(
          'Zapis nie został potwierdzony lub dane są nieaktualne. Zamknij okno i sprawdź stan rezerwacji.',
          'Save could not be confirmed or data is stale. Close the dialog and check the reservation.'
        ));
      } else {
        const messages = {
          RESERVATION_CONFLICT: tr('Wybrany termin jest zajęty.', 'The selected time is occupied.'),
          SLOT_HELD_FOR_WAITLIST: tr('Termin jest zarezerwowany dla listy oczekujących.', 'This time is held for the waitlist.'),
          MIN_ADVANCE_VIOLATED: tr('Nie zachowano minimalnego wyprzedzenia.', 'The minimum advance notice was not met.'),
          OUTSIDE_AVAILABILITY_WINDOW: tr('Termin wykracza poza godziny dostępności.', 'The time is outside availability hours.'),
          MAX_DURATION_EXCEEDED: tr('Przekroczono maksymalny czas rezerwacji.', 'The maximum reservation duration was exceeded.'),
          GROUP_ACCESS_DENIED: tr('Nie masz dostępu do tego zasobu.', 'You do not have access to this resource.'),
          USER_BLOCKED: tr('Twoje konto jest zablokowane.', 'Your account is blocked.'),
        };
        setError(Object.hasOwn(messages, problem.code) ? messages[problem.code] :
          problem.detail || tr('Nie udało się edytować rezerwacji.', 'Could not edit reservation.'));
      }
    } finally {
      setBusy(false);
    }
  };

  const submitCheckIn = async () => {
    const currentTime = Date.now();
    if (busy || !needsCheckIn || currentTime < checkInOpens ||
        currentTime > checkInCloses || currentTime >= Date.parse(reservation.endAt)) {
      setNow(currentTime);
      return;
    }

    setBusy(true);
    try {
      await checkInReservation(user?.access_token, reservation.id);
      onFeedback({ severity: 'success',
        message: tr('Potwierdzono obecność.', 'Check-in confirmed.') });
    } catch (problem) {
      onFeedback({ severity: 'error', message:
        (!problem.status || problem.status >= 500)
          ? tr('Nie udało się potwierdzić wyniku. Sprawdź status rezerwacji.',
            'Could not confirm the result. Check the reservation status.')
          : problem.detail || tr('Nie udało się potwierdzić obecności.', 'Could not check in.'),
      });
    } finally {
      setBusy(false);
      onChange();
    }
  };

  return (
    <>
      {active && now < start && !checkedIn && (
        <Button size="small" variant="outlined" disabled={busy} onClick={openEdit}>
          {tr('Edytuj / przenieś', 'Edit / reschedule')}
        </Button>
      )}

      {checkedIn ? (
        <Typography variant="caption" color="success.main">
          {tr('Potwierdzono obecność', 'Checked in')}: {formatDate(reservation.checkedInAt)}
        </Typography>
      ) : checkInAvailable ? (
        <Button size="small" color="success" variant="contained" disabled={busy}
          onClick={submitCheckIn}>
          {tr('Potwierdź obecność', 'Check in')}
        </Button>
      ) : needsCheckIn && now < checkInOpens ? (
        <Typography variant="caption" color="text.secondary">
          {tr('Check-in od', 'Check-in opens')}: {formatDate(checkInOpens)}
        </Typography>
      ) : needsCheckIn && now > checkInCloses ? (
        <Typography variant="caption" color="text.secondary">
          {tr('Minęło okno Check-in.', 'Check-in window has closed.')}
        </Typography>
      ) : null}

      <Dialog open={Boolean(snapshot)} onClose={closeEdit} fullWidth maxWidth="sm"
        slotProps={{ paper: { component: 'form', onSubmit: submitEdit } }}>
        <DialogTitle>{tr('Edytuj rezerwację', 'Edit reservation')}</DialogTitle>
        <DialogContent dividers>
          {snapshot && form && (
            <Stack spacing={2} sx={{ pt: 1 }}>
              <Typography fontWeight={600}>{snapshot.resource?.name}</Typography>
              <TextField required fullWidth label={t('reservationForm.title')}
                value={form.title} disabled={busy || mustRefresh}
                onChange={(event) => setForm((old) => ({ ...old, title: event.target.value }))}
                slotProps={{ htmlInput: { maxLength: 200 } }} />
              <TextField required fullWidth type="datetime-local" label={t('reservationForm.startAt')}
                value={form.startAt} disabled={busy || mustRefresh}
                onChange={(event) => setForm((old) => ({ ...old, startAt: event.target.value }))}
                slotProps={{ inputLabel: { shrink: true } }} />
              <TextField required fullWidth type="datetime-local" label={t('reservationForm.endAt')}
                value={form.endAt} disabled={busy || mustRefresh}
                onChange={(event) => setForm((old) => ({ ...old, endAt: event.target.value }))}
                slotProps={{ inputLabel: { shrink: true } }} />
              <Typography variant="caption" color="text.secondary">
                {tr('Zmiana terminu może wymagać ponownej akceptacji.', 'A time change may require approval again.')}
              </Typography>
              {error && <Alert severity="error">{error}</Alert>}
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button type="button" disabled={busy} onClick={closeEdit}>{tr('Zamknij', 'Close')}</Button>
          <Button type="submit" variant="contained" disabled={busy || mustRefresh}>
            {tr('Zapisz', 'Save')}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
