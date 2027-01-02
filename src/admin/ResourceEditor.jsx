import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from 'react-oidc-context';
import {
  Alert, Box, Button, Checkbox, Dialog, DialogActions, DialogContent,
  DialogTitle, FormControlLabel, MenuItem, Stack, TextField, Typography,
} from '@mui/material';
import { apiRequest } from '../api/apiClient';
import { getAvailableGroups } from '../api/adminUsersApi';

const weekdays = [
  ['Poniedziałek', 'Monday'],
  ['Wtorek', 'Tuesday'],
  ['Środa', 'Wednesday'],
  ['Czwartek', 'Thursday'],
  ['Piątek', 'Friday'],
  ['Sobota', 'Saturday'],
  ['Niedziela', 'Sunday'],
];

function timeSeconds(value) {
  const match = /^(\d{2}):(\d{2})(?::(\d{2})(\.\d{1,9})?)?$/.exec(value);
  if (!match) return NaN;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  const seconds = Number(match[3] ?? 0) + Number(match[4] ?? 0);
  if (hours > 23 || minutes > 59 || seconds >= 60) return NaN;
  return hours * 3600 + minutes * 60 + seconds;
}

function readWindows(rows, tr) {
  const windows = rows.map(({ dayOfWeek, startTime, endTime }) => {
    const start = timeSeconds(startTime);
    const end = timeSeconds(endTime);
    if (!Number.isInteger(dayOfWeek) || dayOfWeek < 1 || dayOfWeek > 7 ||
        !Number.isFinite(start) || !Number.isFinite(end) || start >= end) {
      throw new Error(tr(
        'Godzina rozpoczęcia musi być wcześniejsza niż zakończenia.',
        'Start time must be earlier than end time.'
      ));
    }
    return { dayOfWeek, startTime, endTime };
  });
  const sorted = [...windows].sort((a, b) =>
    a.dayOfWeek - b.dayOfWeek || timeSeconds(a.startTime) - timeSeconds(b.startTime));
  for (let i = 1; i < sorted.length; i++) {
    const previous = sorted[i - 1];
    const current = sorted[i];
    if (previous.dayOfWeek === current.dayOfWeek &&
        timeSeconds(current.startTime) < timeSeconds(previous.endTime)) {
      throw new Error(tr(
        'Przedziały dostępności w tym samym dniu nie mogą się nakładać.',
        'Availability windows on the same day must not overlap.'
      ));
    }
  }
  return sorted;
}

function readAttributes(definitions, fields) {
  const values = [];
  for (const field of definitions) {
    const raw = String(fields.get('attr.' + field.key) ?? '').trim();
    if (!raw) {
      if (field.required) throw new Error(field.label);
      continue;
    }
    let value = raw;
    if (['INTEGER', 'DECIMAL'].includes(field.type)) {
      value = Number(raw);
      if (!Number.isFinite(value) ||
          (field.type === 'INTEGER' && !Number.isSafeInteger(value)) ||
          (field.min != null && value < field.min) ||
          (field.max != null && value > field.max)) {
        throw new Error(field.label);
      }
    } else if (field.type === 'BOOLEAN') {
      if (!['true', 'false'].includes(raw)) throw new Error(field.label);
      value = raw === 'true';
    } else if (field.type === 'ENUM' && !field.allowedValues?.includes(raw)) {
      throw new Error(field.label);
    }
    values.push([field.key, value]);
  }
  return Object.fromEntries(values);
}

function buildRequest(resource, type, fields, windows, allowedGroups) {
  const name = String(fields.get('name') ?? '').trim();
  if (!name) throw new Error('name');
  const minutes = (key, minimum) => {
    const raw = fields.get(key);
    if (raw == null || raw === '') return null;
    const value = Number(raw);
    if (!Number.isInteger(value) || value < minimum || value > 2147483647) {
      throw new Error(key);
    }
    return value;
  };
  return {
    typeId: type.id,
    name,
    description: String(fields.get('description') ?? '').trim(),
    location: String(fields.get('location') ?? '').trim(),
    attributes: readAttributes(type.attributes ?? [], fields),
    requiresApproval: fields.has('requiresApproval'),
    checkInRequired: fields.has('checkInRequired'),
    minAdvanceMin: minutes('minAdvanceMin', 0),
    maxDurationMin: minutes('maxDurationMin', 1),
    availabilityWindows: windows,
    allowedGroups,
    ...(resource ? { version: resource.version } : {}),
  };
}

export default function ResourceEditor({ resource, resourceTypes = [], onChange }) {
  const { user } = useAuth();
  const { i18n } = useTranslation();
  const en = i18n.resolvedLanguage?.startsWith('en');
  const tr = (pl, english) => en ? english : pl;
  const [open, setOpen] = useState(false);
  const [original, setOriginal] = useState(null);
  const [typeId, setTypeId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [blocked, setBlocked] = useState(false);
  const [windows, setWindows] = useState([]);
  const nextWindowKey = useRef(0);
  const [allowedGroups, setAllowedGroups] = useState([]);
  const [groupResult, setGroupResult] = useState({ status: 'loading', groups: [] });
  const [groupAttempt, setGroupAttempt] = useState(0);
  const accessToken = user?.access_token;

  useEffect(() => {
    if (!open || !accessToken) return;
    const controller = new AbortController();
    getAvailableGroups(accessToken, controller.signal)
      .then((groups) => {
        if (!controller.signal.aborted) {
          setGroupResult({ status: 'ready', groups });
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setGroupResult({ status: 'error', groups: [] });
        }
      });
    return () => controller.abort();
  }, [open, accessToken, groupAttempt]);

  const groupPaths = [...new Set([
    ...groupResult.groups.map((group) => group.path),
    ...allowedGroups,
  ])].filter(Boolean).sort();

  const addWindow = () => {
    const key = nextWindowKey.current++;
    setWindows((previous) => [...previous, {
      key, dayOfWeek: 1, startTime: '08:00', endTime: '16:00',
    }]);
  };

  const updateWindow = (key, field, value) => {
    setWindows((previous) => previous.map((row) =>
      row.key === key ? { ...row, [field]: value } : row));
  };

  const toggleGroup = (path, checked) => {
    setAllowedGroups((previous) => checked
      ? [...new Set([...previous, path])]
      : previous.filter((item) => item !== path));
  };

  const retryGroups = () => {
    setGroupResult({ status: 'loading', groups: [] });
    setGroupAttempt((previous) => previous + 1);
  };
  const type = resourceTypes.find((item) => item.id === typeId);
  const label = resource ? tr('Edytuj', 'Edit') : tr('Dodaj zasób', 'Add resource');
  const start = () => {
    setOriginal(resource ?? null);
    setTypeId(resource?.type?.id ?? '');
    setError('');
    setBlocked(false);
    const existing = resource?.availabilityWindows ?? [];
    nextWindowKey.current = existing.length;
    setWindows(existing.map((row, key) => ({
      key,
      dayOfWeek: row.dayOfWeek,
      startTime: row.startTime,
      endTime: row.endTime,
    })));
    setAllowedGroups([...(resource?.allowedGroups ?? [])]);
    setGroupResult({ status: 'loading', groups: [] });
    setOpen(true);
  };

  const submit = async (event) => {
    event.preventDefault();
    if (busy || blocked || !type) return;
    let payload;
    try {
      payload = buildRequest(
        original, type, new FormData(event.currentTarget),
        readWindows(windows, tr), allowedGroups
      );
    } catch (problem) {
      setError(tr('Sprawdź pole: ', 'Check field: ') + problem.message);
      return;
    }
    setBusy(true);
    setError('');
    try {
      const path = '/api/admin/resources' + (original ? '/' + original.id : '');
      await apiRequest(path, user?.access_token, {
        method: original ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      });
    } catch (problem) {
      const uncertain = !problem.status || problem.status >= 500;
      const conflict = [409, 412].includes(problem.status);
      setBlocked(uncertain || conflict);
      if (uncertain) {
        setError(tr('Nie udało się potwierdzić zapisu. Sprawdź listę przed ponowieniem.',
          'Save unconfirmed. Check the list before retrying.'));
      } else if (conflict) {
        setError(tr('Konflikt zapisu. Odśwież listę i sprawdź aktualne dane.',
          'Save conflict. Refresh the list and check the current data.'));
      } else {
        setError((typeof problem.detail === 'string' && problem.detail) ||
          tr('Nie udało się zapisać zasobu.', 'Could not save resource.') + ' (' + problem.status + ')');
      }
      setBusy(false);
      return;
    }
    setBusy(false);
    setOpen(false);
    void onChange();
  };

  const close = () => {
    if (busy) return;
    setOpen(false);
    if (blocked) void onChange();
  };

  return (
    <>
      <Button variant={resource ? 'outlined' : 'contained'} onClick={start}
        size={resource ? 'small' : 'medium'} disabled={!resourceTypes.length}>
        {label}
      </Button>
      <Dialog open={open} onClose={close} fullWidth maxWidth="sm"
        slotProps={{ paper: { component: 'form', onSubmit: submit } }}>
        <DialogTitle>{original ? tr('Edytuj zasób', 'Edit resource') : label}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField name="name" required label={tr('Nazwa', 'Name')}
              defaultValue={original?.name ?? ''} slotProps={{ htmlInput: { maxLength: 150 } }} />
            <TextField select required label={tr('Kategoria', 'Category')}
              value={typeId} onChange={(event) => setTypeId(event.target.value)}>
              {resourceTypes.map((item) => (
                <MenuItem key={item.id} value={item.id}>{item.name}</MenuItem>
              ))}
            </TextField>
            <TextField name="location" label={tr('Lokalizacja', 'Location')}
              defaultValue={original?.location ?? ''} slotProps={{ htmlInput: { maxLength: 200 } }} />
            <TextField name="description" multiline minRows={2} label={tr('Opis', 'Description')}
              defaultValue={original?.description ?? ''} slotProps={{ htmlInput: { maxLength: 4000 } }} />

            {!!type?.attributes?.length && (
              <Stack key={typeId} spacing={2}>
                <Typography variant="subtitle1" fontWeight={700}>
                  {tr('Cechy zasobu', 'Resource attributes')}
                </Typography>
                {type.attributes.map((field) => {
                  const value = typeId === original?.type?.id
                    ? original.attributes?.[field.key] : undefined;
                  const common = {
                    name: 'attr.' + field.key,
                    label: field.label,
                    required: Boolean(field.required),
                    defaultValue: String(value ?? ''),
                    fullWidth: true,
                  };
                  if (field.type === 'BOOLEAN' || field.type === 'ENUM') {
                    const options = field.type === 'BOOLEAN'
                      ? [['true', tr('Tak', 'Yes')], ['false', tr('Nie', 'No')]]
                      : (field.allowedValues ?? []).map((item) => [item, item]);
                    return (
                      <TextField key={field.key} {...common} select>
                        {!field.required && <MenuItem value="">—</MenuItem>}
                        {options.map(([code, text]) => (
                          <MenuItem key={code} value={code}>{text}</MenuItem>
                        ))}
                      </TextField>
                    );
                  }
                  const numeric = ['INTEGER', 'DECIMAL'].includes(field.type);
                  const hints = [field.min != null && 'min. ' + field.min,
                    field.max != null && 'max. ' + field.max].filter(Boolean).join(' · ');
                  return (
                    <TextField key={field.key} {...common}
                      type={numeric ? 'number' : 'text'}
                      helperText={numeric ? hints : undefined}
                      slotProps={{ htmlInput: numeric ? {
                        min: field.min ?? undefined, max: field.max ?? undefined,
                        step: field.type === 'INTEGER' ? 1 : 'any',
                      } : {} }} />
                  );
                })}
              </Stack>
            )}

            <Typography variant="subtitle1" fontWeight={700}>
              {tr('Zasady rezerwacji', 'Booking rules')}
            </Typography>
            <Box>
              <FormControlLabel control={<Checkbox name="requiresApproval"
                defaultChecked={Boolean(original?.requiresApproval)} />}
                label={tr('Wymaga akceptacji', 'Approval required')} />
              <FormControlLabel control={<Checkbox name="checkInRequired"
                defaultChecked={Boolean(original?.checkInRequired)} />}
                label={tr('Wymaga check-in', 'Check-in required')} />
            </Box>
            <TextField name="minAdvanceMin" type="number"
              label={tr('Minimalne wyprzedzenie (min)', 'Minimum notice (min)')}
              defaultValue={original ? original.minAdvanceMin ?? '' : 0}
              slotProps={{ htmlInput: { min: 0, step: 1 } }} />
            <TextField name="maxDurationMin" type="number"
              label={tr('Maksymalny czas (min)', 'Maximum duration (min)')}
              defaultValue={original?.maxDurationMin ?? ''}
              slotProps={{ htmlInput: { min: 1, step: 1 } }} />
            <Typography variant="subtitle1" fontWeight={700}>
              {tr('Godziny dostępności', 'Availability hours')}
            </Typography>
            {windows.length === 0 && (
              <Typography variant="body2" color="text.secondary">
                {tr('Brak zdefiniowanych okien dostępności.', 'No availability windows defined.')}
              </Typography>
            )}
            {windows.map((row) => (
              <Box key={row.key} sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr 1fr', sm: '1.4fr 1fr 1fr auto' },
                gap: 1, alignItems: 'center',
              }}>
                <TextField select size="small"
                  label={tr('Dzień tygodnia', 'Day of week')}
                  value={row.dayOfWeek} disabled={busy}
                  sx={{ gridColumn: { xs: '1 / -1', sm: 'auto' } }}
                  onChange={(event) => updateWindow(row.key, 'dayOfWeek', Number(event.target.value))}>
                  {weekdays.map(([pl, english], index) => (
                    <MenuItem key={index + 1} value={index + 1}>{tr(pl, english)}</MenuItem>
                  ))}
                </TextField>
                <TextField type="time" size="small" required disabled={busy}
                  label={tr('Od', 'From')} value={row.startTime}
                  onChange={(event) => updateWindow(row.key, 'startTime', event.target.value)}
                  slotProps={{ inputLabel: { shrink: true }, htmlInput: { step: 'any' } }} />
                <TextField type="time" size="small" required disabled={busy}
                  label={tr('Do', 'To')} value={row.endTime}
                  onChange={(event) => updateWindow(row.key, 'endTime', event.target.value)}
                  slotProps={{ inputLabel: { shrink: true }, htmlInput: { step: 'any' } }} />
                <Button type="button" color="error" size="small" disabled={busy}
                  sx={{ gridColumn: { xs: '1 / -1', sm: 'auto' }, justifySelf: 'end' }}
                  onClick={() => setWindows((previous) => previous.filter((item) => item.key !== row.key))}>
                  {tr('Usuń', 'Remove')}
                </Button>
              </Box>
            ))}
            <Box>
              <Button type="button" variant="outlined" disabled={busy} onClick={addWindow}>
                {tr('Dodaj przedział', 'Add time window')}
              </Button>
            </Box>

            <Typography variant="subtitle1" fontWeight={700}>
              {tr('Uprawnione grupy', 'Allowed groups')}
            </Typography>
            {groupResult.status === 'loading' && (
              <Typography variant="body2" color="text.secondary">
                {tr('Pobieranie grup…', 'Loading groups…')}
              </Typography>
            )}
            {groupResult.status === 'error' && (
              <Alert severity="warning" action={
                <Button color="inherit" size="small" type="button" disabled={busy}
                  onClick={retryGroups}>{tr('Ponów', 'Retry')}</Button>
              }>
                {tr(
                  'Nie udało się pobrać grup. Dotychczasowe przypisania zostaną zachowane.',
                  'Could not load groups. Existing assignments will be preserved.'
                )}
              </Alert>
            )}
            {groupResult.status === 'ready' && groupPaths.length === 0 && (
              <Typography variant="body2" color="text.secondary">
                {tr('Brak dostępnych grup.', 'No groups available.')}
              </Typography>
            )}
            <Stack spacing={0}>
              {groupPaths.map((path) => (
                <FormControlLabel key={path} label={path}
                  control={<Checkbox checked={allowedGroups.includes(path)}
                    disabled={busy || groupResult.status !== 'ready'}
                    onChange={(event) => toggleGroup(path, event.target.checked)} />} />
              ))}
            </Stack>
            {error && <Alert severity="error">{error}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button disabled={busy} onClick={close}>{tr('Anuluj', 'Cancel')}</Button>
          <Button type="submit" variant="contained" disabled={busy || blocked || !type}>
            {busy ? tr('Zapisywanie…', 'Saving…') : tr('Zapisz', 'Save')}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
