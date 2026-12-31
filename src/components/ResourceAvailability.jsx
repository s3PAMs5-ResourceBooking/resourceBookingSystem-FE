import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from 'react-oidc-context';
import { useTranslation } from 'react-i18next';

import {
  Card,
  CardContent,
  Typography,
  Stack,
  TextField,
  Button,
  Alert,
  CircularProgress,
} from '@mui/material';

import { getAvailableResources } from '../api/resourcesApi';

function toLocalInput(date) {
  return new Date(
    date.getTime() - date.getTimezoneOffset() * 60000
  ).toISOString().slice(0, 16);
}

function getInitialRange() {
  const start = new Date();

  start.setMinutes(0, 0, 0);
  start.setHours(start.getHours() + 1);

  const end = new Date(start.getTime() + 60 * 60 * 1000);

  return {
    from: toLocalInput(start),
    to: toLocalInput(end),
  };
}

function toApiRange(range) {
  return {
    from: new Date(range.from).toISOString(),
    to: new Date(range.to).toISOString(),
  };
}

export default function ResourceAvailability() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const accessToken = user?.access_token;

  const [form, setForm] = useState(getInitialRange);
  const [query, setQuery] = useState(() => toApiRange(form));
  const [result, setResult] = useState(null);
  const [invalidRange, setInvalidRange] = useState(false);

  useEffect(() => {
    if (!accessToken) return;

    const controller = new AbortController();

    getAvailableResources(
      accessToken,
      query,
      controller.signal
    )
      .then((data) => {
        if (!controller.signal.aborted) {
          setResult({ query, data, error: null });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setResult({ query, data: null, error });
        }
      });

    return () => controller.abort();
  }, [accessToken, query]);

  const current = result?.query === query ? result : null;

  const handleChange = (field) => (event) => {
    setForm((previous) => ({
      ...previous,
      [field]: event.target.value,
    }));

    setInvalidRange(false);
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const start = new Date(form.from).getTime();
    const end = new Date(form.to).getTime();

    if (
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      start <= Date.now() ||
      end <= start
    ) {
      setInvalidRange(true);
      return;
    }

    setInvalidRange(false);
    setQuery(toApiRange(form));
  };

  const dateFormatter = new Intl.DateTimeFormat(
    i18n.resolvedLanguage,
    {
      dateStyle: 'short',
      timeStyle: 'short',
    }
  );

  return (
    <Card variant="outlined">
      <CardContent>
        <Stack spacing={2}>
          <Typography variant="h6" component="h2" fontWeight={700}>
            {t('dashboard.availability.title')}
          </Typography>

          <Stack component="form" spacing={2} onSubmit={handleSubmit}>
            <TextField
              type="datetime-local"
              label={t('reservationForm.startAt')}
              value={form.from}
              onChange={handleChange('from')}
              slotProps={{ inputLabel: { shrink: true } }}
              size="small"
              required
              fullWidth
            />

            <TextField
              type="datetime-local"
              label={t('reservationForm.endAt')}
              value={form.to}
              onChange={handleChange('to')}
              slotProps={{ inputLabel: { shrink: true } }}
              size="small"
              required
              fullWidth
            />

            {invalidRange && (
              <Alert severity="error">
                {t('reservationForm.invalidDates')}
              </Alert>
            )}

            <Button type="submit" variant="outlined" fullWidth>
              {t('dashboard.availability.check')}
            </Button>
          </Stack>

          {!current ? (
            <Stack alignItems="center" sx={{ py: 2 }}>
              <CircularProgress size={24} />
            </Stack>
          ) : current.error ? (
            <Alert severity="warning">
              {t('dashboard.availability.loadError')}
            </Alert>
          ) : (
            <Stack spacing={1}>
              <Typography variant="caption" color="text.secondary">
                {dateFormatter.format(new Date(query.from))}
                {' – '}
                {dateFormatter.format(new Date(query.to))}
              </Typography>

              <Typography
                variant="h4"
                color="success.main"
                fontWeight={700}
              >
                {current.data.totalElements}
              </Typography>

              <Typography variant="body2" color="text.secondary">
                {t('dashboard.availability.available')}
              </Typography>

              {current.data.content.map((resource) => (
                <Button
                  key={resource.id}
                  component={Link}
                  to={`/resources/${resource.id}`}
                  size="small"
                  sx={{ justifyContent: 'flex-start' }}
                >
                  {resource.name}
                </Button>
              ))}

              {current.data.totalElements === 0 && (
                <Alert severity="info">
                  {t('dashboard.availability.empty')}
                </Alert>
              )}
            </Stack>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}