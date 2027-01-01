import { useEffect, useMemo, useState } from 'react';
import { useAuth } from 'react-oidc-context';
import { useTranslation } from 'react-i18next';
import { CoreAdminContext, useGetList } from 'react-admin';
import {
  Alert, Box, Button, Card, Chip, CircularProgress, Dialog,
  DialogActions, DialogContent, DialogTitle, MenuItem, Pagination,
  Stack, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, TextField, Typography,
} from '@mui/material';
import RefreshOutlined from '@mui/icons-material/RefreshOutlined';
import { createDataProvider } from './dataProvider';
import { useCurrentUser } from '../hooks/useCurrentUser';
import {
  setUserBlocked, getUserGroups, getAvailableGroups,
  addUserGroup, removeUserGroup, syncUsers,
} from '../api/adminUsersApi';

const PAGE_SIZE = 10;
const fullName = (user) => [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email;

function UserGroupsDialog({ record, onClose, accessToken }) {
  const { t } = useTranslation();
  const [data, setData] = useState(null);
  const [selected, setSelected] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      getUserGroups(accessToken, record.id, controller.signal),
      getAvailableGroups(accessToken, controller.signal),
    ]).then(([groups, available]) => {
      if (!controller.signal.aborted) setData({ groups, available, attempt });
    }).catch((failure) => {
      if (!controller.signal.aborted) setError({ detail: failure.detail || failure.message, attempt });
    });
    return () => controller.abort();
  }, [accessToken, record.id, attempt]);

  const current = data?.attempt === attempt ? data : null;
  const currentError = error?.attempt === attempt ? error : null;
  const groups = current?.groups ?? [];
  const available = (current?.available ?? []).filter(
    (group) => !groups.some((existing) => existing.path === group.path)
  );

  async function changeGroup(path, add) {
    if (busy || !current) return;
    if (!add && !window.confirm(t('adminUsers.removeGroupConfirm', { group: path }))) return;
    setBusy(true);
    setError(null);
    try {
      const updated = add
        ? await addUserGroup(accessToken, record.id, path)
        : await removeUserGroup(accessToken, record.id, path);
      setData((previous) => ({ ...previous, groups: updated }));
      setSelected('');
    } catch (failure) {
      setError({ detail: failure.detail || failure.message, attempt });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onClose={() => { if (!busy) onClose(); }} fullWidth maxWidth="sm">
      <DialogTitle>{t('adminUsers.groups')} — {fullName(record)}</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2}>
          {currentError && (
            <Alert severity="error">
              {t('adminUsers.actionError')}
              <Typography variant="caption" display="block">{currentError.detail}</Typography>
              {!current && <Button onClick={() => setAttempt((value) => value + 1)}>{t('auth.retry')}</Button>}
            </Alert>
          )}
          {!current && !currentError && <CircularProgress size={26} />}
          {current && (
            <>
              <Typography fontWeight={600}>{t('adminUsers.assignedGroups')}</Typography>
              {groups.length === 0 && <Typography color="text.secondary">{t('adminUsers.noGroups')}</Typography>}
              {groups.map((group) => (
                <Stack key={group.id} direction="row" spacing={1} alignItems="center" justifyContent="space-between">
                  <Typography>{group.path}</Typography>
                  <Button size="small" color="error" disabled={busy} onClick={() => changeGroup(group.path, false)}>
                    {t('adminUsers.removeGroup')}
                  </Button>
                </Stack>
              ))}
              <TextField select label={t('adminUsers.addGroup')} fullWidth value={selected} onChange={(event) => setSelected(event.target.value)} disabled={busy || available.length === 0}>
                <MenuItem value="">{t('adminUsers.selectGroup')}</MenuItem>
                {available.map((group) => <MenuItem key={group.id} value={group.path}>{group.path}</MenuItem>)}
              </TextField>
              <Button variant="contained" disabled={busy || !selected} onClick={() => changeGroup(selected, true)}>
                {t('adminUsers.addGroup')}
              </Button>
            </>
          )}
        </Stack>
      </DialogContent>
      <DialogActions><Button onClick={onClose} disabled={busy}>{t('calendar.close')}</Button></DialogActions>
    </Dialog>
  );
}

function AdminUsersList({ accessToken }) {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const { profile } = useCurrentUser();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [dialog, setDialog] = useState(null);
  const [groupRecord, setGroupRecord] = useState(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [actionError, setActionError] = useState(null);

  const { data = [], total = 0, isPending, error, refetch } = useGetList(
    'users',
    { pagination: { page, perPage: PAGE_SIZE }, filter: { q: query } },
    { retry: false }
  );

  const label = (key, options) => t(`adminUsers.${key}`, options);
  const dateFormatter = new Intl.DateTimeFormat(i18n.resolvedLanguage, { dateStyle: 'medium' });
  const canIdentifySelf = Boolean(profile?.id || user?.profile?.sub);
  const isSelf = (record) =>
    (profile?.id && record.id === profile.id) ||
    (user?.profile?.sub && record.keycloakId === user.profile.sub);

  function openAction(action, record = null) {
    setFeedback(null);
    setActionError(null);
    setDialog({ action, record });
  }

  async function confirmAction() {
    if (!dialog || busy || !accessToken) return;
    if (dialog.action === 'block' && (!canIdentifySelf || isSelf(dialog.record))) return;
    setBusy(true);
    setActionError(null);

    try {
      if (dialog.action === 'sync') {
        const result = await syncUsers(accessToken);
        setFeedback({ severity: 'success', key: 'syncDone', values: result });
      } else {
        const blocked = dialog.action === 'block';
        const result = await setUserBlocked(accessToken, dialog.record.id, blocked);
        setFeedback(result.keycloakSynced
          ? { severity: 'success', key: blocked ? 'blockedDone' : 'unblockedDone' }
          : { severity: 'warning', key: 'localOnly' });
      }
      setDialog(null);
      refetch();
    } catch (failure) {
      setActionError(failure.detail || failure.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Stack spacing={3}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="space-between" alignItems={{ xs: 'stretch', sm: 'center' }}>
        <Box>
          <Typography variant="h4" component="h1" fontWeight={700}>{t('navigation.users')}</Typography>
          <Typography color="text.secondary">{label('description')}</Typography>
        </Box>
        <Button variant="contained" startIcon={<RefreshOutlined />} onClick={() => openAction('sync')}>{label('sync')}</Button>
      </Stack>

      {feedback && (
        <Alert severity={feedback.severity} onClose={() => setFeedback(null)}>
          {label(feedback.key, feedback.values)}
        </Alert>
      )}

      <Stack component="form" direction={{ xs: 'column', sm: 'row' }} spacing={1} onSubmit={(event) => { event.preventDefault(); setQuery(search.trim()); setPage(1); }}>
        <TextField size="small" label={t('header.search')} value={search} onChange={(event) => setSearch(event.target.value)} sx={{ width: { xs: '100%', sm: 340 } }} />
        <Button type="submit" variant="outlined">{t('header.search')}</Button>
      </Stack>

      {isPending ? (
        <Box sx={{ display: 'grid', placeItems: 'center', py: 6 }}><CircularProgress /></Box>
      ) : error ? (
        <Alert severity="error" action={<Button color="inherit" onClick={() => refetch()}>{t('auth.retry')}</Button>}>{label('loadError')}</Alert>
      ) : data.length === 0 ? (
        <Alert severity="info">{label('empty')}</Alert>
      ) : (
        <>
          <Card variant="outlined">
            <TableContainer>
              <Table sx={{ minWidth: 720 }}>
                <TableHead>
                  <TableRow>
                    <TableCell>{label('name')}</TableCell>
                    <TableCell>{label('role')}</TableCell>
                    <TableCell>{label('status')}</TableCell>
                    <TableCell>{label('created')}</TableCell>
                    <TableCell align="right">{label('actions')}</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {data.map((record) => (
                    <TableRow key={record.id} hover>
                      <TableCell>
                        <Typography fontWeight={600}>{fullName(record)} {isSelf(record) && <Chip size="small" label={label('you')} />}</Typography>
                        <Typography variant="caption" color="text.secondary">{record.email}</Typography>
                      </TableCell>
                      <TableCell><Chip size="small" color={record.admin ? 'primary' : 'default'} label={record.admin ? 'ADMIN' : 'USER'} /></TableCell>
                      <TableCell><Chip size="small" variant="outlined" color={record.blocked ? 'error' : 'success'} label={label(record.blocked ? 'blocked' : 'active')} /></TableCell>
                      <TableCell>{record.createdAt ? dateFormatter.format(new Date(record.createdAt)) : '—'}</TableCell>
                      <TableCell align="right">
                        <Stack direction="row" spacing={1} justifyContent="flex-end">
                          <Button size="small" variant="outlined" onClick={() => setGroupRecord(record)}>{label('groups')}</Button>
                          <Button
                            size="small"
                            color={record.blocked ? 'success' : 'error'}
                            disabled={!record.blocked && (!canIdentifySelf || isSelf(record))}
                            onClick={() => openAction(record.blocked ? 'unblock' : 'block', record)}
                          >
                            {label(record.blocked ? 'unblock' : 'block')}
                          </Button>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Card>

          {total > PAGE_SIZE && (
            <Box sx={{ display: 'flex', justifyContent: 'center' }}>
              <Pagination page={page} count={Math.ceil(total / PAGE_SIZE)} onChange={(_, value) => setPage(value)} color="primary" />
            </Box>
          )}
        </>
      )}

      <Dialog open={Boolean(dialog)} onClose={() => { if (!busy) setDialog(null); }} fullWidth maxWidth="sm">
        {dialog && (
          <>
            <DialogTitle>{label(dialog.action)}</DialogTitle>
            <DialogContent>
              <Stack spacing={2}>
                <Typography>{label(`${dialog.action}Confirm`, { name: dialog.record ? fullName(dialog.record) : '' })}</Typography>
                {actionError && <Alert severity="error">{label('actionError')}<Typography variant="caption" display="block">{actionError}</Typography></Alert>}
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button disabled={busy} onClick={() => setDialog(null)}>{t('adminTypes.cancel')}</Button>
              <Button disabled={busy} variant="contained" color={dialog.action === 'block' ? 'error' : 'primary'} onClick={confirmAction}>{label(dialog.action)}</Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      {groupRecord && <UserGroupsDialog key={groupRecord.id} record={groupRecord} accessToken={accessToken} onClose={() => setGroupRecord(null)} />}
    </Stack>
  );
}

export default function AdminUsersPage() {
  const { user } = useAuth();
  const token = user?.access_token;
  const provider = useMemo(() => createDataProvider(token), [token]);

  return (
    <CoreAdminContext dataProvider={provider}>
      <AdminUsersList accessToken={token} />
    </CoreAdminContext>
  );
}
