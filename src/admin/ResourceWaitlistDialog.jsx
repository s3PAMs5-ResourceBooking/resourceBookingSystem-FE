import { useEffect, useState } from 'react';
import { useAuth } from 'react-oidc-context';
import { useTranslation } from 'react-i18next';
import {
  Alert, Box, Button, Chip, CircularProgress, Dialog,
  DialogActions, DialogContent, DialogTitle, Pagination,
  Stack, Typography,
} from '@mui/material';

import { apiRequest } from '../api/apiClient';

const PAGE_SIZE = 10;

const statuses = {
  WAITING: ['Oczekuje', 'Waiting', 'warning'],
  NOTIFIED: ['Powiadomiony', 'Notified', 'info'],
  FULFILLED: ['Zrealizowany', 'Fulfilled', 'success'],
  EXPIRED: ['Wygasły', 'Expired', 'default'],
  CANCELLED: ['Anulowany', 'Cancelled', 'default'],
};

function WaitlistContent({ resourceId }) {
  const { user } = useAuth();
  const { i18n } = useTranslation();
  const en = i18n.resolvedLanguage?.startsWith('en');
  const tr = (pl, english) => en ? english : pl;
  const token = user?.access_token;

  const [page, setPage] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    const params = new URLSearchParams({
      page: String(page),
      size: String(PAGE_SIZE),
    });

    apiRequest(
      `/api/admin/resources/${encodeURIComponent(resourceId)}/waitlist?${params}`,
      token,
      { signal: controller.signal }
    )
      .then((data) => {
        if (!controller.signal.aborted) {
          setResult({ page, attempt, data, error: null });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setResult({ page, attempt, data: null, error });
        }
      });

    return () => controller.abort();
  }, [resourceId, token, page, attempt]);

  const current = result?.page === page && result?.attempt === attempt
    ? result : null;
  const entries = current?.data?.content ?? [];
  const totalPages = current?.data?.totalPages ?? 0;
  const formatter = new Intl.DateTimeFormat(en ? 'en-GB' : 'pl-PL', {
    dateStyle: 'medium', timeStyle: 'short',
  });
  const date = (value) => value && Number.isFinite(Date.parse(value))
    ? formatter.format(new Date(value)) : '—';

  return (
    <Stack spacing={2} sx={{ pt: 1 }}>
      {!current ? (
        <Box sx={{ display: 'grid', placeItems: 'center', p: 2 }}>
          <CircularProgress size={28} />
        </Box>
      ) : current.error ? (
        <Alert severity="error" action={
          <Button size="small" color="inherit"
            onClick={() => setAttempt((value) => value + 1)}>
            {tr('Ponów', 'Retry')}
          </Button>
        }>
          {tr('Nie udało się pobrać kolejki.', 'Could not load the waitlist.')}
        </Alert>
      ) : entries.length === 0 ? (
        <Typography color="text.secondary">
          {tr('Brak wpisów na tej stronie kolejki.', 'No waitlist entries on this page.')}
        </Typography>
      ) : (
        entries.map((entry) => {
          const status = statuses[entry.status];
          return (
            <Box key={entry.id} sx={{
              border: 1, borderColor: 'divider', borderRadius: 1, p: 1.5,
            }}>
              <Stack direction={{ xs: 'column', sm: 'row' }}
                justifyContent="space-between" alignItems={{ xs: 'start', sm: 'center' }}
                spacing={1}>
                <Typography fontWeight={600} sx={{ overflowWrap: 'anywhere' }}>
                  {entry.userEmail || '—'}
                </Typography>
                <Chip size="small" color={status?.[2] ?? 'default'}
                  label={status ? tr(status[0], status[1]) : entry.status} />
              </Stack>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                {date(entry.startAt)} – {date(entry.endAt)}
              </Typography>
              {entry.position != null && (
                <Typography variant="body2">
                  {tr('Pozycja w kolejce', 'Queue position')}: {entry.position}
                </Typography>
              )}
              {entry.status === 'NOTIFIED' && entry.holdUntil && (
                <Typography variant="body2">
                  {tr('Termin wyłączności', 'Exclusive booking until')}: {date(entry.holdUntil)}
                </Typography>
              )}
            </Box>
          );
        })
      )}
      {!current?.error && current && totalPages > 1 && (
        <Box sx={{ alignSelf: 'center' }}>
          <Pagination count={totalPages} page={page + 1}
            onChange={(_, value) => setPage(value - 1)} color="primary" />
        </Box>
      )}
    </Stack>
  );
}

export default function ResourceWaitlistDialog({ resource }) {
  const { i18n } = useTranslation();
  const en = i18n.resolvedLanguage?.startsWith('en');
  const tr = (pl, english) => en ? english : pl;
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button size="small" variant="outlined" onClick={() => setOpen(true)}>
        {tr('Kolejka', 'Waitlist')}
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>
          {tr('Lista oczekujących', 'Waitlist')}: {resource.name}
        </DialogTitle>
        <DialogContent dividers>
          {open && <WaitlistContent resourceId={resource.id} />}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>{tr('Zamknij', 'Close')}</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
