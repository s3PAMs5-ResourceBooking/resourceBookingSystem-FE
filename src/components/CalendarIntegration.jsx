import { useEffect, useState } from 'react';
import { useAuth } from 'react-oidc-context';
import { useTranslation } from 'react-i18next';
import {
  Alert, Button, Card, CardContent, Dialog, DialogActions, DialogContent,
  DialogContentText, DialogTitle, Stack, TextField, Typography,
} from '@mui/material';
import {
  exportReservationsCalendar, getCalendarSubscription, regenerateCalendarSubscription,
} from '../api/reservationsApi';

export default function CalendarIntegration() {
  const { user } = useAuth();
  const { i18n } = useTranslation();
  const token = user?.access_token;
  const en = i18n.resolvedLanguage?.startsWith('en');
  const tr = (pl, english) => en ? english : pl;
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    getCalendarSubscription(token, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setResult({ attempt, url: data.url || '', error: false });
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setResult({ attempt, url: '', error: true });
        }
      });
    return () => controller.abort();
  }, [token, attempt]);

  const current = result?.attempt === attempt ? result : null;
  const url = current?.url ?? '';
  const reload = () => setAttempt((value) => value + 1);

  const download = async () => {
    if (busy) return;
    setBusy('export');
    setFeedback(null);
    try {
      const file = await exportReservationsCalendar(token);
      const objectUrl = URL.createObjectURL(file);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = 'rezerwacje.ics';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      setFeedback({ severity: 'success', message: tr('Rozpoczęto pobieranie pliku .ics.', 'Calendar file download started.') });
    } catch {
      setFeedback({ severity: 'error', message: tr('Nie udało się pobrać kalendarza.', 'Could not download the calendar.') });
    } finally {
      setBusy('');
    }
  };

  const copy = async () => {
    if (!url || busy) return;
    try {
      await navigator.clipboard.writeText(url);
      setFeedback({ severity: 'success', message: tr('Skopiowano prywatny link.', 'Private link copied.') });
    } catch {
      setRevealed(true);
      setFeedback({ severity: 'info', message: tr('Skopiuj link ręcznie z pola poniżej.', 'Copy the link manually from the field below.') });
    }
  };

  const regenerate = async () => {
    if (busy || !current || current.error) return;
    setConfirm(false);
    setBusy('subscription');
    setFeedback(null);
    setRevealed(false);
    try {
      const data = await regenerateCalendarSubscription(token);
      setResult({ attempt, url: data.url || '', error: false });
      setFeedback({ severity: 'success', message: tr('Wygenerowano nowy link subskrypcji.', 'New subscription link generated.') });
    } catch {
      setFeedback({ severity: 'warning', message: tr(
        'Nie udało się potwierdzić wygenerowania linku. Sprawdź aktualny link przed ponowieniem.',
        'Could not confirm link generation. Check the current link before retrying.'
      ) });
      reload();
    } finally {
      setBusy('');
    }
  };

  const beginRegenerate = () => {
    if (url) setConfirm(true);
    else void regenerate();
  };

  return (
    <Card variant="outlined">
      <CardContent>
        <Stack spacing={2}>
          <Typography variant="h6" component="h2" fontWeight={700}>
            {tr('Eksport i subskrypcja iCalendar', 'iCalendar export and subscription')}
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} useFlexGap flexWrap="wrap">
            <Button variant="outlined" disabled={Boolean(busy)} onClick={download}>
              {busy === 'export' ? tr('Pobieranie…', 'Downloading…') : tr('Eksportuj .ics', 'Export .ics')}
            </Button>
            {url && <>
              <Button variant="outlined" disabled={Boolean(busy)} onClick={copy}>
                {tr('Kopiuj link subskrypcji', 'Copy subscription link')}
              </Button>
              <Button disabled={Boolean(busy)} onClick={() => setRevealed((value) => !value)}>
                {revealed ? tr('Ukryj link', 'Hide link') : tr('Pokaż link', 'Show link')}
              </Button>
            </>}
            <Button variant={url ? 'text' : 'outlined'}
              disabled={Boolean(busy) || !current || current.error} onClick={beginRegenerate}>
              {url ? tr('Wygeneruj nowy link', 'Regenerate link') : tr('Utwórz link subskrypcji', 'Create subscription link')}
            </Button>
          </Stack>
          {!current && <Typography variant="body2" color="text.secondary">
            {tr('Pobieranie ustawień subskrypcji…', 'Loading subscription settings…')}
          </Typography>}
          {current?.error && <Alert severity="warning" action={<Button color="inherit" size="small" onClick={reload}>
            {tr('Ponów', 'Retry')}</Button>}>
            {tr('Nie udało się pobrać ustawień subskrypcji.', 'Could not load subscription settings.')}
          </Alert>}
          {url && revealed && (
            <TextField fullWidth size="small" label={tr('Prywatny link subskrypcji', 'Private subscription link')}
              value={url} slotProps={{ input: { readOnly: true } }}
              onFocus={(event) => event.target.select()} />
          )}
          <Typography variant="body2" color="text.secondary">
            {tr('Plik .ics można zaimportować do kalendarza. Link umożliwia subskrypcję i automatyczne aktualizacje w obsługujących ją aplikacjach.',
              'Import the .ics file into a calendar. The subscription link enables automatic updates in compatible calendar apps.')}
          </Typography>
          {url && <Typography variant="caption" color="text.secondary">
            {tr('Nie udostępniaj linku innym osobom – daje dostęp do Twoich rezerwacji. Subskrypcja zewnętrzna wymaga dostępnego adresu serwera.',
              'Do not share this link; it grants access to your reservations. External subscription requires a reachable server URL.')}
          </Typography>}
          {feedback && <Alert severity={feedback.severity}>{feedback.message}</Alert>}
        </Stack>
      </CardContent>

      <Dialog open={confirm} onClose={() => setConfirm(false)}>
        <DialogTitle>{tr('Wygenerować nowy link?', 'Generate a new link?')}</DialogTitle>
        <DialogContent>
          <DialogContentText>
            {tr('Poprzedni link przestanie działać. Konieczne będzie ponowne dodanie subskrypcji w zewnętrznym kalendarzu.',
              'The previous link will stop working. You will need to add the subscription to your external calendar again.')}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirm(false)}>{tr('Anuluj', 'Cancel')}</Button>
          <Button variant="contained" onClick={regenerate}>{tr('Wygeneruj', 'Regenerate')}</Button>
        </DialogActions>
      </Dialog>
    </Card>
  );
}
