import { useState } from 'react';
import { useAuth } from 'react-oidc-context';
import { useTranslation } from 'react-i18next';
import {
  Alert, Button, Dialog, DialogTitle,
  DialogContent, DialogContentText, DialogActions,
} from '@mui/material';

import { apiRequest } from '../api/apiClient';

export default function ResourceStatusAction({ resource, onChange }) {
  const { user } = useAuth();
  const { i18n } = useTranslation();
  const tr = (pl, en) =>
    i18n.resolvedLanguage?.startsWith('en') ? en : pl;

  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [uncertain, setUncertain] = useState(false);

  const active = resource.active;
  const label = active
    ? tr('Dezaktywuj', 'Deactivate')
    : tr('Aktywuj', 'Activate');

  const close = () => {
    if (busy) return;
    setOpen(false);
    if (uncertain) void onChange();
  };

  const confirm = async () => {
    setBusy(true);
    setError('');

    const path = `/api/admin/resources/${resource.id}`;

    try {
      await apiRequest(
        active ? path : `${path}/activate`,
        user?.access_token,
        { method: active ? 'DELETE' : 'POST' }
      );
      setOpen(false);
      void onChange();
    } catch (problem) {
      const unknown = !problem.status || problem.status >= 500;
      setUncertain(unknown);
      setError(unknown
        ? tr('Sprawdź aktualny status zasobu przed ponowieniem.',
             'Check the resource status before retrying.')
        : problem.detail || tr('Operacja nie powiodła się.', 'Operation failed.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button
        size="small"
        variant="outlined"
        color={active ? 'error' : 'success'}
        onClick={() => {
          setError('');
          setUncertain(false);
          setOpen(true);
        }}
      >
        {label}
      </Button>

      <Dialog open={open} onClose={close}>
        <DialogTitle>{label}: {resource.name}</DialogTitle>

        <DialogContent>
          <DialogContentText>
            {active
              ? tr(
                  'Przyszłe rezerwacje i wpisy na liście oczekujących zostaną anulowane. Użytkownicy otrzymają powiadomienia.',
                  'Future reservations and waitlist entries will be cancelled. Users will be notified.'
                )
              : tr(
                  'Zasób ponownie będzie dostępny do rezerwacji.',
                  'The resource will be available for booking again.'
                )}
          </DialogContentText>

          {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
        </DialogContent>

        <DialogActions>
          <Button onClick={close} disabled={busy}>
            {tr('Anuluj', 'Cancel')}
          </Button>
          <Button
            variant="contained"
            color={active ? 'error' : 'success'}
            onClick={confirm}
            disabled={busy || uncertain}
          >
            {label}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}