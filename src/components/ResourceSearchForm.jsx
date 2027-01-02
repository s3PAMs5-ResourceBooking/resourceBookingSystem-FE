import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Alert, Box, Button, Card, CardContent, MenuItem, Stack, TextField, Typography,
} from '@mui/material';
import SearchOutlined from '@mui/icons-material/SearchOutlined';
import { validSearchRange } from '../api/resourcesApi';

function toLocalDateTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function numericFilterError(fields, definitions) {
  for (const field of definitions) {
    if (!['INTEGER', 'DECIMAL'].includes(field.type)) continue;
    const min = String(fields.get(`attr.${field.key}.gte`) ?? '').trim();
    const max = String(fields.get(`attr.${field.key}.lte`) ?? '').trim();
    const valid = (value) => !value || (Number.isFinite(Number(value)) &&
      (field.type !== 'INTEGER' || Number.isSafeInteger(Number(value))));
    if (!valid(min) || !valid(max) || (min && max && Number(min) > Number(max))) return field;
  }
  return null;
}

function readFilters(fields, definitions) {
  const params = new URLSearchParams();
  for (const field of definitions) {
    const prefix = `attr.${field.key}`;
    const names = ['INTEGER', 'DECIMAL'].includes(field.type)
      ? [`${prefix}.gte`, `${prefix}.lte`]
      : [field.type === 'STRING' ? `${prefix}.like` : prefix];
    for (const name of names) {
      const value = String(fields.get(name) ?? '').trim();
      if (value) params.set(name, value);
    }
  }
  return params;
}

export default function ResourceSearchForm({
  searchParams, resourceTypes = [], typesLoading, typesError, onSearch, onClear,
}) {
  const { t, i18n } = useTranslation();
  const en = i18n.resolvedLanguage?.startsWith('en');
  const tr = (pl, english) => en ? english : pl;
  const appliedType = searchParams.get('typeId') ?? '';
  const [typeId, setTypeId] = useState(appliedType);
  const [error, setError] = useState('');
  const type = resourceTypes.find((item) => item.id === typeId);
  const definitions = type?.attributes ?? [];
  const initialFilter = (key) => appliedType === typeId ? searchParams.get(key) ?? '' : '';

  const submit = (event) => {
    event.preventDefault();
    setError('');
    const fields = new FormData(event.currentTarget);
    const from = String(fields.get('from') ?? '');
    const to = String(fields.get('to') ?? '');

    if (!validSearchRange(from, to)) {
      setError(tr(
        'Podaj obie daty i upewnij się, że koniec jest późniejszy niż początek.',
        'Enter both dates and make sure the end is later than the start.'
      ));
      return;
    }

    const invalidField = numericFilterError(fields, definitions);
    if (invalidField) {
      setError(tr('Nieprawidłowy zakres: ', 'Invalid range: ') + (invalidField.label || invalidField.key));
      return;
    }

    const params = readFilters(fields, definitions);
    const q = String(fields.get('q') ?? '').trim();
    const location = String(fields.get('location') ?? '').trim();
    if (q) params.set('q', q);
    if (location) params.set('location', location);
    if (typeId) params.set('typeId', typeId);
    if (from && to) {
      params.set('from', new Date(from).toISOString());
      params.set('to', new Date(to).toISOString());
    }
    onSearch(params);
  };

  const grid = {
    display: 'grid',
    gridTemplateColumns: {
      xs: '1fr',
      sm: 'repeat(2, minmax(0, 1fr))',
      lg: 'repeat(3, minmax(0, 1fr))',
    },
    gap: 2,
  };

  return (
    <Card variant="outlined">
      <CardContent>
        <Stack component="form" onSubmit={submit} spacing={2}>
          <Box sx={grid}>
            <TextField name="q" label={t('resources.search')} size="small"
              defaultValue={searchParams.get('q') ?? ''} />
            <TextField name="location" label={t('resources.location')} size="small"
              defaultValue={searchParams.get('location') ?? ''} />
            <TextField select label={t('resources.category')} size="small"
              value={typeId}
              disabled={typesLoading}
              error={Boolean(typesError)}
              helperText={typesError ? t('dashboard.resourceTypesLoadError') : undefined}
              onChange={(event) => {
                setTypeId(event.target.value);
                setError('');
              }}>
              <MenuItem value="">{t('resources.allCategories')}</MenuItem>
              {typeId && !type && <MenuItem value={typeId}>{t('resources.selectedCategory')}</MenuItem>}
              {resourceTypes.map((item) => (
                <MenuItem key={item.id} value={item.id}>{item.name}</MenuItem>
              ))}
            </TextField>
          </Box>

          <Stack spacing={1}>
            <Typography fontWeight={600}>{tr('Dostępność w terminie', 'Availability in date range')}</Typography>
            <Box sx={{ ...grid, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' } }}>
              <TextField name="from" type="datetime-local" size="small"
                defaultValue={toLocalDateTime(searchParams.get('from'))}
                label={tr('Od', 'From')} slotProps={{ inputLabel: { shrink: true } }} />
              <TextField name="to" type="datetime-local" size="small"
                defaultValue={toLocalDateTime(searchParams.get('to'))}
                label={tr('Do', 'To')} slotProps={{ inputLabel: { shrink: true } }} />
            </Box>
          </Stack>

          {definitions.length > 0 && (
            <Stack key={typeId} spacing={1.5}>
              <Typography fontWeight={600}>{tr('Cechy zasobu', 'Resource attributes')}</Typography>
              <Box sx={grid}>
                {definitions.map((field) => {
                  const name = `attr.${field.key}`;
                  const label = field.label || field.key;
                  if (['INTEGER', 'DECIMAL'].includes(field.type)) {
                    const step = field.type === 'INTEGER' ? 1 : 'any';
                    return (
                      <Stack key={field.key} spacing={1}>
                        <Typography variant="body2" color="text.secondary">{label}</Typography>
                        <Stack direction="row" spacing={1}>
                          <TextField name={`${name}.gte`} type="number" size="small" fullWidth
                            label={tr('Od', 'Min')} defaultValue={initialFilter(`${name}.gte`)}
                            slotProps={{ htmlInput: { step } }} />
                          <TextField name={`${name}.lte`} type="number" size="small" fullWidth
                            label={tr('Do', 'Max')} defaultValue={initialFilter(`${name}.lte`)}
                            slotProps={{ htmlInput: { step } }} />
                        </Stack>
                      </Stack>
                    );
                  }
                  if (field.type === 'BOOLEAN' || field.type === 'ENUM') {
                    const options = field.type === 'BOOLEAN'
                      ? [['true', tr('Tak', 'Yes')], ['false', tr('Nie', 'No')]]
                      : (field.allowedValues ?? []).map((value) => [value, value]);
                    return (
                      <TextField key={field.key} name={name} select label={label}
                        defaultValue={initialFilter(name)} size="small">
                        <MenuItem value="">{tr('Dowolne', 'Any')}</MenuItem>
                        {options.map(([value, text]) => <MenuItem key={value} value={value}>{text}</MenuItem>)}
                      </TextField>
                    );
                  }
                  return (
                    <TextField key={field.key} name={`${name}.like`} label={label}
                      defaultValue={initialFilter(`${name}.like`)} size="small" />
                  );
                })}
              </Box>
            </Stack>
          )}

          {error && <Alert severity="error">{error}</Alert>}
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} justifyContent="flex-end">
            <Button type="button" onClick={onClear} variant="outlined">{tr('Wyczyść filtry', 'Clear filters')}</Button>
            <Button type="submit" variant="contained" disabled={typesLoading}
              startIcon={<SearchOutlined />}>{t('header.search')}</Button>
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}
