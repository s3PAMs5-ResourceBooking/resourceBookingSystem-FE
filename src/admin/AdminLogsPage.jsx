import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Alert, Box, Button, Card, CardContent, Chip, CircularProgress, Pagination,
  Stack, Tab, Tabs, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, TextField, Typography,
} from '@mui/material';
import { getAuditLogs, getLoginEvents } from '../api/adminReportsApi';
import { useAdminQuery } from '../hooks/useAdminQuery';

const PAGE_SIZE = 20;
const uuidPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

function formatDate(value, locale) {
  return value && Number.isFinite(Date.parse(value))
    ? new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
    : '—';
}

function QueryState({ query, tr, children }) {
  if (query.isLoading) return <Box sx={{ display: 'grid', placeItems: 'center', py: 4 }}><CircularProgress /></Box>;
  if (query.error) return (
    <Alert severity="error" action={<Button color="inherit" size="small" onClick={query.reload}>
      {tr('Ponów', 'Retry')}</Button>}>
      {query.error.status && query.error.status < 500 && typeof query.error.detail === 'string'
        ? query.error.detail : tr('Nie udało się pobrać logów.', 'Could not load logs.')}
    </Alert>
  );
  return children;
}

function Details({ data, tr }) {
  if (!data || !Object.keys(data).length) return '—';
  return (
    <Box component="details" sx={{ maxWidth: 350 }}>
      <Box component="summary" sx={{ cursor: 'pointer', color: 'primary.main' }}>{tr('Szczegóły', 'Details')}</Box>
      <Box component="pre" sx={{
        fontSize: 12, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere',
        maxHeight: 240, overflow: 'auto', bgcolor: 'action.hover', p: 1, borderRadius: 1,
      }}>{JSON.stringify(data, null, 2)}</Box>
    </Box>
  );
}

function AuditTab({ tr, locale }) {
  const [filters, setFilters] = useState({});
  const [page, setPage] = useState(0);
  const [validation, setValidation] = useState('');
  const query = useAdminQuery(getAuditLogs, { ...filters, page, size: PAGE_SIZE });
  const entries = query.data?.content ?? [];
  const totalPages = query.data?.totalPages ?? 0;

  const onSearch = (event) => {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const next = {};
    for (const field of ['action', 'entityType', 'entityId', 'actorId']) {
      const value = String(fields.get(field) ?? '').trim();
      if (value) next[field] = ['action', 'entityType'].includes(field) ? value.toUpperCase() : value;
    }
    if (['entityId', 'actorId'].some((key) => next[key] && !uuidPattern.test(next[key]))) {
      setValidation(tr('Identyfikator użytkownika lub obiektu musi być UUID.', 'User and entity identifiers must be UUIDs.'));
      return;
    }
    for (const field of ['from', 'to']) {
      const value = String(fields.get(field) ?? '');
      if (value) {
        const time = new Date(value);
        if (!Number.isFinite(time.getTime())) {
          setValidation(tr('Nieprawidłowa data.', 'Invalid date.'));
          return;
        }
        next[field] = time.toISOString();
      }
    }
    if (next.from && next.to && Date.parse(next.from) >= Date.parse(next.to)) {
      setValidation(tr('Koniec zakresu musi być późniejszy niż początek.', 'End must be later than start.'));
      return;
    }
    setValidation('');
    setFilters(next);
    setPage(0);
    query.reload();
  };

  return (
    <Stack spacing={2}>
      <Card variant="outlined">
        <CardContent>
          <Stack component="form" onSubmit={onSearch} spacing={2}
            onReset={() => {
              setFilters({});
              setPage(0);
              setValidation('');
              query.reload();
            }}>
            <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: {
              xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(3, minmax(0, 1fr))',
            } }}>
              <TextField name="action" size="small" label={tr('Operacja', 'Action')} placeholder="RESOURCE_UPDATED" />
              <TextField name="entityType" size="small" label={tr('Typ obiektu', 'Entity type')} placeholder="RESOURCE" />
              <TextField name="actorId" size="small" label={tr('ID użytkownika', 'Actor ID')} />
              <TextField name="entityId" size="small" label={tr('ID obiektu', 'Entity ID')} />
              <TextField name="from" type="datetime-local" size="small" label={tr('Od', 'From')}
                slotProps={{ inputLabel: { shrink: true } }} />
              <TextField name="to" type="datetime-local" size="small" label={tr('Do', 'To')}
                slotProps={{ inputLabel: { shrink: true } }} />
            </Box>
            {validation && <Alert severity="warning">{validation}</Alert>}
            <Stack direction="row" spacing={1} justifyContent="flex-end">
              <Button type="reset" variant="outlined">{tr('Wyczyść', 'Clear')}</Button>
              <Button type="submit" variant="contained">{tr('Filtruj', 'Filter')}</Button>
            </Stack>
          </Stack>
        </CardContent>
      </Card>
      <QueryState query={query} tr={tr}>
        <Typography color="text.secondary" variant="body2">
          {tr('Liczba zdarzeń', 'Events')}: {query.data?.totalElements ?? 0}
        </Typography>
        {entries.length === 0 ? <Alert severity="info">{tr('Brak zdarzeń.', 'No events.')}</Alert> : (
          <Card variant="outlined">
            <TableContainer>
              <Table size="small" sx={{ minWidth: 850 }}>
                <TableHead><TableRow>
                  <TableCell>{tr('Data', 'Date')}</TableCell>
                  <TableCell>{tr('Operacja', 'Action')}</TableCell>
                  <TableCell>{tr('Użytkownik', 'Actor')}</TableCell>
                  <TableCell>{tr('Obiekt', 'Entity')}</TableCell>
                  <TableCell>{tr('Dane', 'Data')}</TableCell>
                </TableRow></TableHead>
                <TableBody>{entries.map((entry) => (
                  <TableRow key={entry.id} hover>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDate(entry.occurredAt, locale)}</TableCell>
                    <TableCell><Chip size="small" variant="outlined" label={entry.action} /></TableCell>
                    <TableCell sx={{ overflowWrap: 'anywhere', maxWidth: 180 }}>{entry.actorId || '—'}</TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>{entry.entityType || '—'}</Typography>
                      <Typography variant="caption" sx={{ overflowWrap: 'anywhere' }}>{entry.entityId || ''}</Typography>
                    </TableCell>
                    <TableCell><Details data={entry.details} tr={tr} /></TableCell>
                  </TableRow>
                ))}</TableBody>
              </Table>
            </TableContainer>
          </Card>
        )}
        {totalPages > 1 && <Box sx={{ display: 'flex', justifyContent: 'center' }}>
          <Pagination count={totalPages} page={page + 1} onChange={(_, value) => setPage(value - 1)} color="primary" />
        </Box>}
      </QueryState>
    </Stack>
  );
}

function LoginTab({ tr, locale }) {
  const [keycloakUserId, setKeycloakUserId] = useState('');
  const [page, setPage] = useState(0);
  const query = useAdminQuery(getLoginEvents, { keycloakUserId, page, size: PAGE_SIZE });
  const entries = query.data ?? [];

  return (
    <Stack spacing={2}>
      <Stack component="form" direction={{ xs: 'column', sm: 'row' }} spacing={1}
        onSubmit={(event) => {
          event.preventDefault();
          setKeycloakUserId(String(new FormData(event.currentTarget).get('keycloakUserId') ?? '').trim());
          setPage(0);
          query.reload();
        }}>
        <TextField name="keycloakUserId" size="small" label={tr('ID użytkownika Keycloak', 'Keycloak user ID')} fullWidth />
        <Button type="submit" variant="contained">{tr('Filtruj', 'Filter')}</Button>
      </Stack>

      <QueryState query={query} tr={tr}>
        {entries.length === 0 ? <Alert severity="info">
          {tr('Brak zdarzeń logowania. Jeżeli lista jest zawsze pusta, sprawdź konfigurację zapisywania zdarzeń w Keycloak.',
            'No login events. If the list is always empty, check Keycloak event storage settings.')}
        </Alert> : (
          <Card variant="outlined">
            <TableContainer>
              <Table size="small" sx={{ minWidth: 760 }}>
                <TableHead><TableRow>
                  <TableCell>{tr('Data', 'Date')}</TableCell>
                  <TableCell>{tr('Zdarzenie', 'Event')}</TableCell>
                  <TableCell>{tr('Użytkownik', 'User')}</TableCell>
                  <TableCell>IP</TableCell>
                  <TableCell>{tr('Klient', 'Client')}</TableCell>
                  <TableCell>{tr('Błąd', 'Error')}</TableCell>
                </TableRow></TableHead>
                <TableBody>{entries.map((entry, index) => (
                  <TableRow key={`${entry.time}-${entry.userId}-${index}`} hover>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDate(entry.time, locale)}</TableCell>
                    <TableCell><Chip size="small" variant="outlined"
                      color={entry.type === 'LOGIN_ERROR' ? 'error' : entry.type === 'LOGIN' ? 'success' : 'default'}
                      label={entry.type} /></TableCell>
                    <TableCell sx={{ maxWidth: 190, overflowWrap: 'anywhere' }}>{entry.userId || '—'}</TableCell>
                    <TableCell>{entry.ipAddress || '—'}</TableCell>
                    <TableCell>{entry.clientId || '—'}</TableCell>
                    <TableCell>{entry.error || '—'}</TableCell>
                  </TableRow>
                ))}</TableBody>
              </Table>
            </TableContainer>
          </Card>
        )}
        <Stack direction="row" spacing={2} alignItems="center" justifyContent="center">
          <Button size="small" variant="outlined" disabled={page === 0}
            onClick={() => setPage((value) => Math.max(0, value - 1))}>{tr('Poprzednia', 'Previous')}</Button>
          <Typography variant="body2">{page + 1}</Typography>
          <Button size="small" variant="outlined" disabled={entries.length < PAGE_SIZE}
            onClick={() => setPage((value) => value + 1)}>{tr('Następna', 'Next')}</Button>
        </Stack>
      </QueryState>
    </Stack>
  );
}

export default function AdminLogsPage() {
  const { t, i18n } = useTranslation();
  const en = i18n.resolvedLanguage?.startsWith('en');
  const tr = (pl, english) => en ? english : pl;
  const [tab, setTab] = useState(0);
  return (
    <Stack spacing={3}>
      <Typography variant="h4" component="h1" fontWeight={700}>{t('navigation.logs')}</Typography>
      <Tabs value={tab} onChange={(_, value) => setTab(value)} variant="scrollable" scrollButtons="auto">
        <Tab id="audit-tab" aria-controls="audit-panel" label={tr('Dziennik audytu', 'Audit log')} />
        <Tab id="login-tab" aria-controls="login-panel" label={tr('Zdarzenia logowania', 'Login events')} />
      </Tabs>
      {tab === 0 ? (
        <Box role="tabpanel" id="audit-panel" aria-labelledby="audit-tab">
          <AuditTab tr={tr} locale={en ? 'en-GB' : 'pl-PL'} />
        </Box>
      ) : (
        <Box role="tabpanel" id="login-panel" aria-labelledby="login-tab">
          <LoginTab tr={tr} locale={en ? 'en-GB' : 'pl-PL'} />
        </Box>
      )}
    </Stack>
  );
}
