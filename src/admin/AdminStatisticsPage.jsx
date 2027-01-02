import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { alpha } from '@mui/material/styles';
import {
  Alert, Box, Button, Card, CardContent, CircularProgress, Stack,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  TextField, Tooltip, Typography,
} from '@mui/material';
import { getAdminStats } from '../api/adminReportsApi';
import { useAdminQuery } from '../hooks/useAdminQuery';

const days = [
  ['Pon', 'Mon'], ['Wt', 'Tue'], ['Śr', 'Wed'], ['Czw', 'Thu'],
  ['Pt', 'Fri'], ['Sob', 'Sat'], ['Nd', 'Sun'],
];

function dateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function rangeFromDates(from, to) {
  if (!from || !to) return null;
  const start = new Date(`${from}T00:00:00`);
  const end = new Date(`${to}T00:00:00`);
  if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end < start) return null;
  end.setDate(end.getDate() + 1);
  if (end - start > 400 * 86400000) return null;
  return { from: start.toISOString(), to: end.toISOString() };
}

function initialDates() {
  const end = new Date();
  const start = new Date(end);
  start.setDate(start.getDate() - 29);
  return { from: dateKey(start), to: dateKey(end) };
}

function MetricCard({ label, value }) {
  return (
    <Card variant="outlined">
      <CardContent>
        <Typography color="text.secondary" variant="body2">{label}</Typography>
        <Typography variant="h4" fontWeight={700} sx={{ mt: 1 }}>{value}</Typography>
      </CardContent>
    </Card>
  );
}

function Heatmap({ data, tr, number }) {
  const matrix = Array.from({ length: 7 }, (_, day) =>
    Array.from({ length: 24 }, (_, hour) => Number(data?.matrix?.[day]?.[hour] ?? 0)));
  const max = Math.max(0, ...matrix.flat());

  return (
    <Card variant="outlined">
      <CardContent>
        <Stack spacing={2}>
          <Box>
            <Typography variant="h6" component="h2" fontWeight={700}>
              {tr('Heatmapa popularności', 'Popularity heatmap')}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {tr('Liczba rezerwacji według dnia tygodnia i godziny.', 'Reservations by day of week and hour.')}
            </Typography>
          </Box>
          <Box sx={{ overflowX: 'auto', pb: 1 }}>
            <Box component="table" sx={{
              borderCollapse: 'separate', borderSpacing: '3px',
              minWidth: 760, width: '100%', textAlign: 'center',
            }}>
              <thead>
                <tr>
                  <th scope="col" aria-label={tr('Dzień', 'Day')} />
                  {Array.from({ length: 24 }, (_, hour) => (
                    <Box component="th" scope="col" key={hour} sx={{ fontSize: 11, fontWeight: 500 }}>
                      {String(hour).padStart(2, '0')}
                    </Box>
                  ))}
                </tr>
              </thead>
              <tbody>
                {matrix.map((row, day) => (
                  <tr key={day}>
                    <Box component="th" scope="row" sx={{ fontSize: 12, fontWeight: 600, pr: 1, whiteSpace: 'nowrap' }}>
                      {tr(...days[day])}
                    </Box>
                    {row.map((count, hour) => (
                      <Box component="td" key={hour} sx={{ p: 0 }}>
                        <Tooltip title={`${tr(...days[day])} ${String(hour).padStart(2, '0')}:00 – ${number(count)}`}>
                          <Box sx={(theme) => ({
                            minWidth: 24, height: 28, borderRadius: 0.75,
                            display: 'grid', placeItems: 'center', fontSize: 11,
                            bgcolor: count > 0
                              ? alpha(theme.palette.primary.main, 0.18 + 0.62 * count / (max || 1))
                              : theme.palette.action.hover,
                            color: 'text.primary',
                          })}>
                            {count}
                          </Box>
                        </Tooltip>
                      </Box>
                    ))}
                  </tr>
                ))}
              </tbody>
            </Box>
          </Box>
          <Stack direction="row" spacing={1} alignItems="center">
            <Typography variant="caption" color="text.secondary">0</Typography>
            {[0, 0.25, 0.5, 0.75, 1].map((level) => <Box key={level} sx={(theme) => ({
              width: 18, height: 14, borderRadius: 0.5,
              bgcolor: level === 0 ? theme.palette.action.hover : alpha(theme.palette.primary.main, 0.18 + 0.62 * level),
            })} />)}
            <Typography variant="caption" color="text.secondary">{number(max)}</Typography>
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}

function Utilization({ rows, tr, number, percent }) {
  const max = Math.max(100, ...rows.map((row) => row.utilizationPercent ?? 0));
  return (
    <Card variant="outlined">
      <CardContent>
        <Typography variant="h6" component="h2" fontWeight={700} sx={{ mb: 2 }}>
          {tr('Wykorzystanie zasobów', 'Resource utilization')}
        </Typography>
        {rows.length ? (
          <TableContainer>
            <Table size="small" sx={{ minWidth: 520 }}>
              <TableHead>
                <TableRow>
                  <TableCell>{tr('Zasób', 'Resource')}</TableCell>
                  <TableCell align="right">{tr('Zarezerwowane (h)', 'Reserved (h)')}</TableCell>
                  <TableCell align="right">{tr('Dostępne (h)', 'Available (h)')}</TableCell>
                  <TableCell>{tr('Wykorzystanie', 'Utilization')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.resourceId} hover>
                    <TableCell>{row.resourceName}</TableCell>
                    <TableCell align="right">{number(row.reservedHours)}</TableCell>
                    <TableCell align="right">{number(row.availableHours)}</TableCell>
                    <TableCell sx={{ minWidth: 130 }}>
                      <Stack spacing={0.5}>
                        <Typography variant="body2" fontWeight={600}>{percent(row.utilizationPercent)}</Typography>
                        <Box sx={{ bgcolor: 'action.hover', borderRadius: 1, height: 8, overflow: 'hidden' }}>
                          <Box sx={{ bgcolor: 'primary.main', height: '100%', borderRadius: 1,
                            width: `${Math.max(0, Math.min(100, 100 * row.utilizationPercent / max))}%` }} />
                        </Box>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        ) : <Typography color="text.secondary">{tr('Brak zasobów.', 'No resources.')}</Typography>}
        {max > 100 && <Typography variant="caption" color="text.secondary">
          {tr('Skala wykresu', 'Bar scale')}: 0–{percent(max)}
        </Typography>}
      </CardContent>
    </Card>
  );
}

export default function AdminStatisticsPage() {
  const { t, i18n } = useTranslation();
  const en = i18n.resolvedLanguage?.startsWith('en');
  const tr = (pl, english) => en ? english : pl;
  const locale = en ? 'en-GB' : 'pl-PL';
  const number = (value) => value == null ? '—' :
    new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(value);
  const percent = (value) => value == null ? '—' :
    new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 2 }).format(value / 100);
  const [dates, setDates] = useState(initialDates);
  const [range, setRange] = useState(() => rangeFromDates(dates.from, dates.to));
  const [validation, setValidation] = useState(false);
  const { data, error, isLoading, reload } = useAdminQuery(getAdminStats, range);
  const summary = data?.summary;
  const draftRange = rangeFromDates(dates.from, dates.to);
  const unapplied = !draftRange || draftRange.from !== range.from || draftRange.to !== range.to;

  return (
    <Stack spacing={3}>
      <Typography variant="h4" component="h1" fontWeight={700}>{t('navigation.statistics')}</Typography>
      <Card variant="outlined">
        <CardContent>
          <Stack component="form" spacing={2} onSubmit={(event) => {
            event.preventDefault();
            const next = rangeFromDates(dates.from, dates.to);
            setValidation(!next);
            if (next) {
              setRange(next);
              reload();
            }
          }}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField type="date" label={tr('Od', 'From')} required size="small"
                value={dates.from} onChange={(event) => setDates((old) => ({ ...old, from: event.target.value }))}
                slotProps={{ inputLabel: { shrink: true } }} />
              <TextField type="date" label={tr('Do (włącznie)', 'Through')} required size="small"
                value={dates.to} onChange={(event) => setDates((old) => ({ ...old, to: event.target.value }))}
                slotProps={{ inputLabel: { shrink: true } }} />
              <Button type="submit" variant="contained">{tr('Pokaż statystyki', 'Show statistics')}</Button>
            </Stack>
            {unapplied && !validation && <Typography variant="caption" color="text.secondary">
              {tr('Zastosuj zakres, aby zaktualizować wyniki.', 'Apply the date range to update the results.')}
            </Typography>}
            {validation && <Alert severity="warning">
              {tr('Wybierz prawidłowy zakres nie dłuższy niż 400 dni.',
                'Select a valid period no longer than 400 days.')}
            </Alert>}
          </Stack>
        </CardContent>
      </Card>

      {isLoading ? <Box sx={{ display: 'grid', placeItems: 'center', py: 4 }}><CircularProgress /></Box>
        : error ? <Alert severity="error" action={<Button color="inherit" size="small" onClick={reload}>
          {tr('Ponów', 'Retry')}</Button>}>
          {error.status && error.status < 500 && error.detail
            ? error.detail : tr('Nie udało się pobrać statystyk.', 'Could not load statistics.')}
        </Alert> : summary && (
          <>
            <Box sx={{ display: 'grid', gridTemplateColumns: {
              xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(5, minmax(0, 1fr))',
            }, gap: 2 }}>
              <MetricCard label={tr('Rezerwacje', 'Reservations')} value={number(summary.total)} />
              <MetricCard label={tr('Odrzucenia', 'Rejection rate')} value={percent(summary.rejectionRatePercent)} />
              <MetricCard label={tr('Anulowania', 'Cancellation rate')} value={percent(summary.cancellationRatePercent)} />
              <MetricCard label={tr('Nieobecności', 'No-show rate')} value={percent(summary.noShowRatePercent)} />
              <MetricCard label={tr('Śr. czas decyzji (min)', 'Avg. decision time (min)')} value={number(summary.averageDecisionMinutes)} />
            </Box>

            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" component="h2" fontWeight={700} sx={{ mb: 1.5 }}>
                  {tr('Rezerwacje według statusu', 'Reservations by status')}
                </Typography>
                {Object.keys(summary.byStatus ?? {}).length ? (
                  <Stack spacing={1.5}>
                    {Object.entries(summary.byStatus).map(([status, count]) => (
                      <Box key={status}>
                        <Stack direction="row" justifyContent="space-between">
                          <Typography variant="body2">{t(`status.${status.toLowerCase()}`, { defaultValue: status })}</Typography>
                          <Typography variant="body2" fontWeight={600}>{number(count)}</Typography>
                        </Stack>
                        <Box sx={{ height: 7, mt: 0.5, borderRadius: 1, bgcolor: 'action.hover', overflow: 'hidden' }}>
                          <Box sx={{ height: '100%', bgcolor: 'primary.main', borderRadius: 1,
                            width: `${summary.total ? count * 100 / summary.total : 0}%` }} />
                        </Box>
                      </Box>
                    ))}
                  </Stack>
                ) : <Typography color="text.secondary">{tr('Brak rezerwacji w wybranym okresie.', 'No reservations in the selected period.')}</Typography>}
              </CardContent>
            </Card>
            <Utilization rows={data.utilization ?? []} tr={tr} number={number} percent={percent} />
            <Heatmap data={data.heatmap} tr={tr} number={number} />
          </>
        )}
    </Stack>
  );
}
