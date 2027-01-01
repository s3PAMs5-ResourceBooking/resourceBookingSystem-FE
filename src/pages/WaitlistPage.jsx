import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from 'react-oidc-context';
import { useTranslation } from 'react-i18next';

import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Pagination,
  Stack,
  TextField,
  Typography,
} from '@mui/material';

import HourglassEmptyOutlined from '@mui/icons-material/HourglassEmptyOutlined';
import RefreshOutlined from '@mui/icons-material/RefreshOutlined';

import { getMyWaitlist, leaveWaitlist } from '../api/waitlistApi';
import { createReservation } from '../api/reservationsApi';

const PAGE_SIZE = 10;
const statusColors = {
  WAITING: 'warning',
  NOTIFIED: 'success',
  FULFILLED: 'info',
  EXPIRED: 'default',
  CANCELLED: 'default',
};

function useMyWaitlist(page, attempt) {
  const { user } = useAuth();
  const accessToken = user?.access_token;
  const [result, setResult] = useState(null);
  const key = `${page}|${attempt}`;

  useEffect(() => {
    if (!accessToken) return;

    const controller = new AbortController();
    getMyWaitlist(accessToken, { page, size: PAGE_SIZE }, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setResult({ key, data, error: null });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setResult({ key, data: null, error });
      });
    return () => controller.abort();
  }, [accessToken, page, key]);

  const current = result?.key === key ? result : null;

  return {
    entries: current?.data?.content ?? [],
    totalPages: current?.data?.totalPages ?? 0,
    error: current?.error ?? null,
    isLoading: current === null,
  };
}

export default function WaitlistPage() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const accessToken = user?.access_token;
  const [page, setPage] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [dialog, setDialog] = useState(null);
  const [title, setTitle] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [now, setNow] = useState(() => Date.now());

  const { entries, totalPages, error, isLoading } = useMyWaitlist(page, attempt);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(timer);
  }, []);

  const dateFormatter = new Intl.DateTimeFormat(
    i18n.resolvedLanguage,
    { dateStyle: 'medium', timeStyle: 'short' }
  );
  const formatDate = (value) => value ? dateFormatter.format(new Date(value)) : '—';
  const refresh = () => setAttempt((value) => value + 1);

  function openDialog(entry, action) {
    setTitle('');
    setDialog({ entry, action });
  }

  async function confirmAction(event) {
    event.preventDefault();
    if (!dialog || busy || !accessToken) return;

    const { entry, action } = dialog;
    if (action === 'claim' && !title.trim()) return;

    if (action === 'claim' && (
      !entry.holdUntil ||
      Date.parse(entry.holdUntil) <= Date.now() ||
      Date.parse(entry.startAt) <= Date.now()
    )) {
      setFeedback({ severity: 'warning', key: 'waitlist.offerExpired' });
      setDialog(null);
      refresh();
      return;
    }

    setBusy(true);
    setFeedback(null);

    try {
      if (action === 'leave') {
        await leaveWaitlist(accessToken, entry.id);
        setFeedback({ severity: 'success', key: 'waitlist.left' });
      } else {
        const reservation = await createReservation(accessToken, {
          resourceId: entry.resourceId,
          startAt: entry.startAt,
          endAt: entry.endAt,
          title: title.trim(),
        });
        setFeedback({
          severity: 'success',
          key: reservation.status === 'PENDING'
            ? 'reservationForm.pending'
            : 'reservationForm.created',
        });
      }
    } catch {
      setFeedback({ severity: 'error', key: 'waitlist.actionError' });
    } finally {
      setBusy(false);
      setDialog(null);
      refresh();
    }
  }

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
            {t('navigation.waitlist')}
          </Typography>
          <Typography color="text.secondary">
            {t('waitlist.description')}
          </Typography>
        </Box>
        <Button
          variant="outlined"
          startIcon={<RefreshOutlined />}
          onClick={refresh}
          disabled={isLoading || busy}
        >
          {t('waitlist.refresh')}
        </Button>
      </Stack>

      {feedback && (
        <Alert severity={feedback.severity} onClose={() => setFeedback(null)}>
          {t(feedback.key)}
        </Alert>
      )}

      <Card variant="outlined">
        <CardContent>
          {isLoading ? (
            <Box sx={{ display: 'grid', placeItems: 'center', py: 4 }}>
              <CircularProgress size={28} />
            </Box>
          ) : error ? (
            <Alert
              severity="error"
              action={<Button color="inherit" size="small" onClick={refresh}>{t('dashboard.retry')}</Button>}
            >
              {t('waitlist.loadError')}
            </Alert>
          ) : entries.length === 0 ? (
            <Stack spacing={2} alignItems="center" sx={{ py: 5 }}>
              <HourglassEmptyOutlined color="disabled" sx={{ fontSize: 44 }} />
              <Typography color="text.secondary">{t('waitlist.empty')}</Typography>
              <Button component={Link} to="/resources" variant="contained">
                {t('navigation.resources')}
              </Button>
            </Stack>
          ) : (
            <Stack spacing={2} divider={<Divider flexItem />}>
              {entries.map((entry) => {
                const active = ['WAITING', 'NOTIFIED'].includes(entry.status);
                const canClaim = entry.status === 'NOTIFIED' &&
                  Boolean(entry.holdUntil) &&
                  Date.parse(entry.holdUntil) > now &&
                  Date.parse(entry.startAt) > now;

                return (
                  <Stack
                    key={entry.id}
                    direction={{ xs: 'column', md: 'row' }}
                    alignItems={{ xs: 'stretch', md: 'center' }}
                    spacing={2}
                    sx={{ py: 1 }}
                  >
                    <Stack spacing={1} sx={{ flex: 1, minWidth: 0 }}>
                      <Stack direction="row" spacing={1} alignItems="center" useFlexGap flexWrap="wrap">
                        <Typography fontWeight={700}>
                          {entry.resourceName}
                        </Typography>
                        <Chip
                          size="small"
                          color={statusColors[entry.status] || 'default'}
                          label={t(`waitlist.status.${entry.status}`, { defaultValue: entry.status })}
                        />
                      </Stack>
                      <Typography variant="body2" color="text.secondary">
                        {formatDate(entry.startAt)} – {formatDate(entry.endAt)}
                      </Typography>
                      {entry.position !== null && entry.position !== undefined && (
                        <Typography variant="body2">
                          {t('waitlist.position', { position: entry.position })}
                        </Typography>
                      )}
                      {entry.status === 'NOTIFIED' && (
                        <Alert severity={canClaim ? 'success' : 'warning'}>
                          {canClaim
                            ? t('waitlist.holdUntil', { date: formatDate(entry.holdUntil) })
                            : t('waitlist.offerExpired')}
                        </Alert>
                      )}
                    </Stack>
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                      {canClaim && (
                        <Button variant="contained" onClick={() => openDialog(entry, 'claim')} disabled={busy}>
                          {t('waitlist.claim')}
                        </Button>
                      )}
                      {active && (
                        <Button variant="outlined" color="error" onClick={() => openDialog(entry, 'leave')} disabled={busy}>
                          {t('waitlist.leave')}
                        </Button>
                      )}
                      {entry.status === 'FULFILLED' && (
                        <Button component={Link} to="/reservations" variant="outlined">
                          {t('navigation.reservations')}
                        </Button>
                      )}
                    </Stack>
                  </Stack>
                );
              })}
            </Stack>
          )}

          {!isLoading && !error && totalPages > 1 && (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
              <Pagination
                count={totalPages}
                page={page + 1}
                onChange={(_, value) => setPage(value - 1)}
                color="primary"
                disabled={busy}
              />
            </Box>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={Boolean(dialog)}
        onClose={() => { if (!busy) setDialog(null); }}
        fullWidth
        maxWidth="sm"
      >
        {dialog && (
          <Box component="form" onSubmit={confirmAction}>
            <DialogTitle>
              {t(dialog.action === 'claim' ? 'waitlist.claim' : 'waitlist.leave')}
            </DialogTitle>
            <DialogContent>
              <Stack spacing={2}>
                <Typography>{dialog.entry.resourceName}</Typography>
                <Typography color="text.secondary">
                  {formatDate(dialog.entry.startAt)} – {formatDate(dialog.entry.endAt)}
                </Typography>
                {dialog.action === 'claim' ? (
                  <TextField
                    label={t('reservationForm.title')}
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    required
                    fullWidth
                    disabled={busy}
                  />
                ) : (
                  <Typography>{t('waitlist.leaveConfirm')}</Typography>
                )}
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button disabled={busy} onClick={() => setDialog(null)}>
                {t('calendar.close')}
              </Button>
              <Button
                variant="contained"
                color={dialog.action === 'leave' ? 'error' : 'primary'}
                type="submit"
                disabled={busy || (dialog.action === 'claim' && !title.trim())}
              >
                {t(dialog.action === 'claim' ? 'waitlist.claim' : 'waitlist.leave')}
              </Button>
            </DialogActions>
          </Box>
        )}
      </Dialog>
    </Stack>
  );
}
