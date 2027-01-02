import { useTranslation } from 'react-i18next';
import { Box, Chip, Divider, Stack, Typography } from '@mui/material';
import { useResourceTypes } from '../hooks/useResourceTypes';

const weekdays = [
  ['Poniedziałek', 'Monday'],
  ['Wtorek', 'Tuesday'],
  ['Środa', 'Wednesday'],
  ['Czwartek', 'Thursday'],
  ['Piątek', 'Friday'],
  ['Sobota', 'Saturday'],
  ['Niedziela', 'Sunday'],
];

function displayTime(value) {
  return typeof value === 'string'
    ? value.replace(/^(\d{2}:\d{2}):00(?:\.0+)?$/, '$1')
    : '—';
}

export default function ResourceFacts({ resource }) {
  const { i18n } = useTranslation();
  const en = i18n.resolvedLanguage?.startsWith('en');
  const tr = (pl, english) => en ? english : pl;
  const { resourceTypes = [] } = useResourceTypes();
  const type = resourceTypes.find((item) => item.id === resource.type?.id);
  const definitions = type?.attributes ?? [];
  const attributes = resource.attributes ?? {};
  const definitionMap = new Map(definitions.map((item) => [item.key, item]));
  const keys = [...new Set([
    ...definitions.map((item) => item.key).filter((key) => Object.hasOwn(attributes, key)),
    ...Object.keys(attributes),
  ])];

  const formatAttribute = (value) => {
    if (typeof value === 'boolean') return value ? tr('Tak', 'Yes') : tr('Nie', 'No');
    if (typeof value === 'number') {
      return new Intl.NumberFormat(en ? 'en-GB' : 'pl-PL', {
        maximumFractionDigits: 15,
      }).format(value);
    }
    return value == null ? '—' : String(value);
  };

  const windows = resource.availabilityWindows ?? [];
  const groups = resource.allowedGroups ?? [];

  return (
    <Stack spacing={2} divider={<Divider flexItem />}>
      {keys.length > 0 && (
        <Stack spacing={1}>
          <Typography variant="h6" component="h2" fontWeight={700}>
            {tr('Cechy zasobu', 'Resource attributes')}
          </Typography>
          <Box component="dl" sx={{ m: 0, display: 'grid', gridTemplateColumns: {
            xs: '1fr', sm: 'minmax(0, 1fr) minmax(0, 1fr)',
          }, gap: 1.5 }}>
            {keys.map((key) => (
              <Box key={key} sx={{ minWidth: 0 }}>
                <Typography component="dt" variant="body2" color="text.secondary">
                  {definitionMap.get(key)?.label || key}
                </Typography>
                <Typography component="dd" sx={{ m: 0, fontWeight: 600 }}>
                  {formatAttribute(attributes[key])}
                </Typography>
              </Box>
            ))}
          </Box>
        </Stack>
      )}

      <Stack spacing={1}>
        <Typography variant="h6" component="h2" fontWeight={700}>
          {tr('Godziny dostępności', 'Availability hours')}
        </Typography>
        {windows.length === 0 ? (
          <Typography color="text.secondary" variant="body2">
            {tr('Brak zdefiniowanych okien dostępności.', 'No availability windows defined.')}
          </Typography>
        ) : (
          <>
            {weekdays.map(([pl, english], index) => {
              const intervals = windows.filter((row) => row.dayOfWeek === index + 1)
                .sort((a, b) => a.startTime.localeCompare(b.startTime));
              return (
                <Stack key={index} direction="row" spacing={2} justifyContent="space-between">
                  <Typography variant="body2">{tr(pl, english)}</Typography>
                  <Typography variant="body2" textAlign="right"
                    color={intervals.length ? 'text.primary' : 'text.secondary'}>
                    {intervals.length
                      ? intervals.map((row) => `${displayTime(row.startTime)} – ${displayTime(row.endTime)}`).join(', ')
                      : '—'}
                  </Typography>
                </Stack>
              );
            })}
            <Typography variant="caption" color="text.secondary">
              {tr('Czas lokalny strefy aplikacji.', 'Local time in the application time zone.')}
            </Typography>
          </>
        )}
      </Stack>

      {groups.length > 0 && (
        <Stack spacing={1}>
          <Typography variant="h6" component="h2" fontWeight={700}>
            {tr('Uprawnione grupy', 'Allowed groups')}
          </Typography>
          <Stack direction="row" flexWrap="wrap" useFlexGap spacing={1}>
            {groups.map((group) => <Chip size="small" variant="outlined" key={group} label={group} />)}
          </Stack>
        </Stack>
      )}
    </Stack>
  );
}
