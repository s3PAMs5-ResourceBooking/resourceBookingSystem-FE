import { useState } from 'react';
import { useAuth } from 'react-oidc-context';
import { useTranslation } from 'react-i18next';

import {
  Card,
  CardContent,
  Stack,
  Typography,
  TextField,
  Button,
  Alert,
} from '@mui/material';

import { createReservation } from '../api/reservationsApi';

const initialForm = {
  title: '',
  startAt: '',
  endAt: '',
};
function formatDuration(minutes, language) {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  const formatUnit = (value, unit) =>
    new Intl.NumberFormat(language, {
      style: 'unit',
      unit,
      unitDisplay: 'short',
    }).format(value);

  return [
    hours > 0 ? formatUnit(hours, 'hour') : '',
    remainingMinutes > 0
      ? formatUnit(remainingMinutes, 'minute')
      : '',
  ].filter(Boolean).join(' ');
}
export default function ReservationForm({ resourceId, minAdvanceMin,
  maxDurationMin }) {
  const { user } = useAuth();
  const { t, i18n } = useTranslation();

  const [form, setForm] = useState(initialForm);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const handleChange = (field) => (event) => {
    setForm((previous) => ({
      ...previous,
      [field]: event.target.value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setFeedback(null);

    const start = new Date(form.startAt);
    const end = new Date(form.endAt);

    if (
      Number.isNaN(start.getTime()) ||
      Number.isNaN(end.getTime()) ||
      start.getTime() <= Date.now() ||
      end <= start
    ) {
      setFeedback({
        severity: 'error',
        key: 'reservationForm.invalidDates',
      });

      return;
    }

    if (!form.title.trim()) {
      setFeedback({
        severity: 'error',
        key: 'reservationForm.titleRequired',
      });

      return;
    }

    setIsSubmitting(true);

    try {
      const reservation = await createReservation(user?.access_token, {
        resourceId,
        title: form.title.trim(),
        startAt: start.toISOString(),
        endAt: end.toISOString(),
      });

      setFeedback({
        severity: 'success',
        key:
          reservation.status === 'PENDING'
            ? 'reservationForm.pending'
            : 'reservationForm.created',
      });

      setForm(initialForm);
   } catch (error) {
  let key = 'reservationForm.createError';

  if (error.code === 'MIN_ADVANCE_VIOLATED') {
    key = 'reservationForm.minAdvanceViolated';
  } else if (!error.status || error.status >= 500) {
    key = 'reservationForm.createUnconfirmed';
  }

  setFeedback({
    severity: 'error',
    key,
    status: error.status,
  });
} finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card variant="outlined">
      <CardContent>
        <Stack
          component="form"
          spacing={2}
          onSubmit={handleSubmit}
        >
          <Typography variant="h6">
            {t('reservationForm.heading')}
          </Typography>
{(minAdvanceMin > 0 || maxDurationMin > 0) && (
  <Alert severity="info">
    <Stack spacing={0.5}>
      {minAdvanceMin > 0 && (
        <Typography variant="body2">
          {t('reservationForm.minAdvance', {
            duration: formatDuration(
              minAdvanceMin,
              i18n.resolvedLanguage
            ),
          })}
        </Typography>
      )}

      {maxDurationMin > 0 && (
        <Typography variant="body2">
          {t('reservationForm.maxDuration', {
            duration: formatDuration(
              maxDurationMin,
              i18n.resolvedLanguage
            ),
          })}
        </Typography>
      )}
    </Stack>
  </Alert>
)}
          <TextField
            label={t('reservationForm.title')}
            value={form.title}
            onChange={handleChange('title')}
            required
            fullWidth
            disabled={isSubmitting}
          />

          <TextField
            label={t('reservationForm.startAt')}
            type="datetime-local"
            value={form.startAt}
            onChange={handleChange('startAt')}
            slotProps={{ inputLabel: { shrink: true } }}
            required
            fullWidth
            disabled={isSubmitting}
          />

          <TextField
            label={t('reservationForm.endAt')}
            type="datetime-local"
            value={form.endAt}
            onChange={handleChange('endAt')}
            slotProps={{ inputLabel: { shrink: true } }}
            required
            fullWidth
            disabled={isSubmitting}
          />

          {feedback && (
            <Alert severity={feedback.severity}>
              {t(feedback.key)}
              {feedback.status ? ` (${feedback.status})` : ''}
            </Alert>
          )}

          <Button
            variant="contained"
            type="submit"
            disabled={isSubmitting}
          >
            {t('reservationForm.submit')}
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
}