import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Alert, Box, Button, Card, Chip, CircularProgress, MenuItem, Pagination, Stack,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography,
} from '@mui/material';
import ResourceEditor from './ResourceEditor';
import { getResourcePolicies } from '../api/adminReportsApi';
import { useAdminQuery } from '../hooks/useAdminQuery';
import { useResourceTypes } from '../hooks/useResourceTypes';

const days = [
  ['Pon', 'Mon'], ['Wt', 'Tue'], ['Śr', 'Wed'], ['Czw', 'Thu'],
  ['Pt', 'Fri'], ['Sob', 'Sat'], ['Nd', 'Sun'],
];

function compactTime(value) {
  return typeof value === 'string' ? value.replace(/^(\d{2}:\d{2}):00(?:\.0+)?$/, '$1') : '—';
}

export default function AdminPoliciesPage() {
  const { t, i18n } = useTranslation();
  const en = i18n.resolvedLanguage?.startsWith('en');
  const tr = (pl, english) => en ? english : pl;
  const [page, setPage] = useState(0);
  const [filters, setFilters] = useState({});
  const { resourceTypes = [], isLoading: typesLoading, error: typesError } = useResourceTypes();
  const query = useAdminQuery(getResourcePolicies, { ...filters, page, size: 10 });
  const rows = query.data?.content ?? [];

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h4" component="h1" fontWeight={700}>{t('navigation.policies')}</Typography>
        <Typography color="text.secondary">
          {tr('Reguły przypisane do poszczególnych zasobów.', 'Rules assigned to individual resources.')}
        </Typography>
      </Box>
      <Stack component="form" direction={{ xs: 'column', sm: 'row' }} spacing={1}
        onSubmit={(event) => {
          event.preventDefault();
          const fields = new FormData(event.currentTarget);
          setFilters({ q: String(fields.get('q') ?? '').trim(), typeId: String(fields.get('typeId') ?? '') });
          setPage(0);
          query.reload();
        }}>
        <TextField name="q" label={t('resources.search')} size="small" fullWidth />
        <TextField name="typeId" select defaultValue="" label={t('resources.category')}
          disabled={typesLoading} size="small" sx={{ minWidth: 190 }}
          error={Boolean(typesError)}>
          <MenuItem value="">{t('resources.allCategories')}</MenuItem>
          {resourceTypes.map((type) => <MenuItem key={type.id} value={type.id}>{type.name}</MenuItem>)}
        </TextField>
        <Button type="submit" variant="contained">{t('header.search')}</Button>
      </Stack>
      {query.isLoading ? <Box sx={{ display: 'grid', placeItems: 'center', py: 4 }}><CircularProgress /></Box>
        : query.error ? <Alert severity="error" action={<Button color="inherit" size="small" onClick={query.reload}>{tr('Ponów', 'Retry')}</Button>}>
          {tr('Nie udało się pobrać polityk zasobów.', 'Could not load resource policies.')}
        </Alert> : rows.length === 0 ? <Alert severity="info">{tr('Brak zasobów.', 'No resources.')}</Alert> : (
          <Card variant="outlined">
            <TableContainer>
              <Table size="small" sx={{ minWidth: 1000 }}>
                <TableHead><TableRow>
                  <TableCell>{tr('Zasób', 'Resource')}</TableCell>
                  <TableCell>{tr('Akceptacja / Check-in', 'Approval / Check-in')}</TableCell>
                  <TableCell>{tr('Wyprzedzenie (min)', 'Minimum notice (min)')}</TableCell>
                  <TableCell>{tr('Maks. czas (min)', 'Max. duration (min)')}</TableCell>
                  <TableCell>{tr('Dostępność', 'Availability')}</TableCell>
                  <TableCell>{tr('Uprawnione grupy', 'Allowed groups')}</TableCell>
                  <TableCell>{tr('Akcje', 'Actions')}</TableCell>
                </TableRow></TableHead>
                <TableBody>{rows.map((resource) => (
                  <TableRow key={resource.id} hover sx={{ verticalAlign: 'top' }}>
                    <TableCell>
                      <Typography fontWeight={600} variant="body2">{resource.name}</Typography>
                      <Typography color="text.secondary" variant="caption">{resource.type?.name}</Typography>
                      {!resource.active && <Box sx={{ mt: 0.5 }}>
                        <Chip size="small" label={tr('Nieaktywny', 'Inactive')} variant="outlined" />
                      </Box>}
                    </TableCell>
                    <TableCell>
                      <Stack spacing={0.75} alignItems="flex-start">
                        <Chip size="small" variant="outlined" color={resource.requiresApproval ? 'warning' : 'default'}
                          label={resource.requiresApproval ? tr('Akceptacja: tak', 'Approval: yes') : tr('Akceptacja: nie', 'Approval: no')} />
                        <Chip size="small" variant="outlined" color={resource.checkInRequired ? 'info' : 'default'}
                          label={resource.checkInRequired ? tr('Check-in: tak', 'Check-in: yes') : tr('Check-in: nie', 'Check-in: no')} />
                      </Stack>
                    </TableCell>
                    <TableCell>{resource.minAdvanceMin ?? '—'}</TableCell>
                    <TableCell>{resource.maxDurationMin ?? '—'}</TableCell>
                    <TableCell>
                      {resource.availabilityWindows?.length ? (
                        <Stack spacing={0.25}>
                          {resource.availabilityWindows.map((row, index) => (
                            <Typography key={index} variant="caption" sx={{ whiteSpace: 'nowrap' }}>
                              {tr(...(days[row.dayOfWeek - 1] ?? ['—', '—']))}: {compactTime(row.startTime)}–{compactTime(row.endTime)}
                            </Typography>
                          ))}
                        </Stack>
                      ) : tr('Całodobowo', '24/7')}
                    </TableCell>
                    <TableCell>
                      {resource.allowedGroups?.length ? (
                        <Stack alignItems="flex-start" spacing={0.5}>
                          {resource.allowedGroups.map((group) => <Chip size="small" key={group} label={group} />)}
                        </Stack>
                      ) : tr('Bez ograniczeń grupowych', 'No group restrictions')}
                    </TableCell>
                    <TableCell>
                      <ResourceEditor resource={resource} resourceTypes={resourceTypes} onChange={query.reload} />
                    </TableCell>
                  </TableRow>
                ))}</TableBody>
              </Table>
            </TableContainer>
          </Card>
        )}
      {(query.data?.totalPages ?? 0) > 1 && (
        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
          <Pagination count={query.data.totalPages} page={page + 1}
            onChange={(_, value) => setPage(value - 1)} color="primary" />
        </Box>
      )}
    </Stack>
  );
}
