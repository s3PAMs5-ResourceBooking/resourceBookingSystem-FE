import { useState } from 'react';
import { Link } from 'react-router-dom';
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
import { joinWaitlist } from '../api/waitlistApi';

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
    remainingMinutes > 0 ? formatUnit(remainingMinutes, 'minute') : '',
  ].filter(Boolean).join(' ');
}

export default function ReservationForm({
  resourceId,
  minAdvanceMin,
  maxDurationMin,
}) {
  const { user } = useAuth();
  const { t, i18n } = useTranslation();

  const [form, setForm] = useState(initialForm);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [joinOffer, setJoinOffer] = useState(null);

  const handleChange = (field) => (event) => {
    setForm((previous) => ({
      ...previous,
      [field]: event.target.value,
    }));
    setJoinOffer(null);
    setFeedback(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    setFeedback(null);
    setJoinOffer(null);

    const start = new Date(form.startAt);
    const end = new Date(form.endAt);

    if (
      Number.isNaN(start.getTime()) ||
      Number.isNaN(end.getTime()) ||
      start.getTime() <= Date.now() ||
      end <= start
    ) {
      setFeedback({ severity: 'error', key: 'reservationForm.invalidDates' });
      return;
    }

    if (!form.title.trim()) {
      setFeedback({ severity: 'error', key: 'reservationForm.titleRequired' });
      return;
    }

    const slot = {
      resourceId,
      startAt: start.toISOString(),
      endAt: end.toISOString(),
    };

    setIsSubmitting(true);

    try {
      const reservation = await createReservation(user?.access_token, {
        ...slot,
        title: form.title.trim(),
      });

      setFeedback({
        severity: 'success',
        key: reservation.status === 'PENDING'
          ? 'reservationForm.pending'
          : 'reservationForm.created',
      });
      setForm(initialForm);
    } catch (error) {
      let key = 'reservationForm.createError';

      if (['RESERVATION_CONFLICT', 'SLOT_HELD_FOR_WAITLIST'].includes(error.code)) {
        setJoinOffer(slot);
        setFeedback({ severity: 'warning', key: 'waitlist.conflict' });
        return;
      }

      if (error.code === 'MIN_ADVANCE_VIOLATED') {
        key = 'reservationForm.minAdvanceViolated';
      } else if (!error.status || error.status >= 500) {
        key = 'reservationForm.createUnconfirmed';
      }

      setFeedback({ severity: 'error', key, status: error.status });
    } finally {
      setIsSubmitting(false);
    }
  };

  async function handleJoin() {
    if (!joinOffer || joinOffer.resourceId !== resourceId || isSubmitting) return;

    setIsSubmitting(true);
    setFeedback(null);

    try {
      await joinWaitlist(user?.access_token, joinOffer);
      setJoinOffer(null);
      setFeedback({ severity: 'success', key: 'waitlist.joined', link: true });
      setForm(initialForm);
    } catch (error) {
      if (error.code === 'ALREADY_ON_WAITLIST') {
        setJoinOffer(null);
        setFeedback({ severity: 'info', key: 'waitlist.alreadyJoined', link: true });
      } else if (error.code === 'SLOT_AVAILABLE') {
        setJoinOffer(null);
        setFeedback({ severity: 'info', key: 'waitlist.slotAvailable' });
      } else {
        setFeedback({ severity: 'error', key: 'waitlist.actionError' });
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card variant="outlined">
      <CardContent>
        <Stack component="form" spacing={2} onSubmit={handleSubmit}>
          <Typography variant="h6">
            {t('reservationForm.heading')}
          </Typography>

          {(minAdvanceMin > 0 || maxDurationMin > 0) && (
            <Alert severity="info">
              <Stack spacing={0.5}>
                {minAdvanceMin > 0 && (
                  <Typography variant="body2">
                    {t('reservationForm.minAdvance', {
                      duration: formatDuration(minAdvanceMin, i18n.resolvedLanguage),
                    })}
                  </Typography>
                )}
                {maxDurationMin > 0 && (
                  <Typography variant="body2">
                    {t('reservationForm.maxDuration', {
                      duration: formatDuration(maxDurationMin, i18n.resolvedLanguage),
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
              {feedback.link && (
                <Button component={Link} to="/waitlist" size="small" sx={{ display: 'block', mt: 1 }}>
                  {t('navigation.waitlist')}
                </Button>
              )}
            </Alert>
          )}

          {joinOffer?.resourceId === resourceId && (
            <Button
              type="button"
              variant="outlined"
              color="warning"
              disabled={isSubmitting}
              onClick={handleJoin}
            >
              {t('waitlist.join')}
            </Button>
          )}

          <Button variant="contained" type="submit" disabled={isSubmitting}>
            {t('reservationForm.submit')}
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
}
