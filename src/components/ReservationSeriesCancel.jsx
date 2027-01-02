import { useEffect, useState } from 'react';
import { useAuth } from 'react-oidc-context';
import { useTranslation } from 'react-i18next';
import {
  Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle,
} from '@mui/material';
import { cancelReservationSeries } from '../api/reservationsApi';

export default function ReservationSeriesCancel({ reservation, onChange, onFeedback }) {
  const { user } = useAuth();
  const { i18n } = useTranslation();
  const tr = (pl, english) => i18n.resolvedLanguage?.startsWith('en') ? english : pl;
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now);

useEffect(() => {
  const timer = setInterval(() => setNow(Date.now()), 10000);

  return () => clearInterval(timer);
}, []);
  if (!reservation.seriesId || !['APPROVED', 'PENDING'].includes(reservation.status) ||
      Date.parse(reservation.startAt) <= now());

  const cancel = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await cancelReservationSeries(user?.access_token, reservation.seriesId);
      onFeedback({ severity: 'success', message: tr(
        'Anulowano przyszłe wystąpienia serii.', 'Future occurrences of the series were cancelled.'
      ) });
    } catch (problem) {
      onFeedback({
        severity: 'error', message: !problem.status || problem.status >= 500
          ? tr('Nie udało się potwierdzić anulowania. Sprawdź stan rezerwacji.', 'Could not confirm cancellation. Check reservation status.')
          : problem.detail || tr('Nie udało się anulować serii.', 'Could not cancel series.'),
      });
    } finally {
      setBusy(false);
      setOpen(false);
      onChange();
    }
  };

  return (
    <>
      <Button color="error" size="small" variant="text" onClick={() => setOpen(true)}>
        {tr('Anuluj serię', 'Cancel series')}
      </Button>
      <Dialog open={open} onClose={() => { if (!busy) setOpen(false); }}>
        <DialogTitle>{tr('Anulować serię rezerwacji?', 'Cancel reservation series?')}</DialogTitle>
        <DialogContent>
          <DialogContentText>
            {tr('Anulowane zostaną wszystkie przyszłe aktywne wystąpienia tej serii. Rezerwacje historyczne zostaną zachowane.',
              'All future active occurrences of this series will be cancelled. Previous reservations will be preserved.')}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button disabled={busy} onClick={() => setOpen(false)}>{tr('Pozostaw', 'Keep')}</Button>
          <Button disabled={busy} variant="contained" color="error" onClick={cancel}>
            {tr('Anuluj serię', 'Cancel series')}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
