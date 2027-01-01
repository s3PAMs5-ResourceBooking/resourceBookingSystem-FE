import { useMemo, useState } from 'react';
import { useAuth } from 'react-oidc-context';
import { useTranslation } from 'react-i18next';
import { CoreAdminContext, useDataProvider, useGetList } from 'react-admin';
import {
  Alert, Box, Button, Card, CardContent, Chip, CircularProgress,
  Dialog, DialogActions, DialogContent, DialogTitle, Divider,
  FormControlLabel, IconButton, MenuItem, Pagination, Stack,
  Switch, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, TextField, Typography,
} from '@mui/material';
import AddOutlined from '@mui/icons-material/AddOutlined';
import DeleteOutline from '@mui/icons-material/DeleteOutlined';
import EditOutlined from '@mui/icons-material/EditOutlined';
import { createDataProvider } from './dataProvider';

const TYPES = ['STRING', 'INTEGER', 'DECIMAL', 'BOOLEAN', 'ENUM'];
const CODE_PATTERN = /^[A-Z][A-Z0-9_]{1,31}$/;
const KEY_PATTERN = /^[a-zA-Z][a-zA-Z0-9_]{0,49}$/;
const PAGE_SIZE = 10;

function newAttribute() {
  return {
    rowId: crypto.randomUUID(),
    key: '', label: '', type: 'STRING', required: false,
    enumText: '', min: '', max: '',
  };
}

function toForm(record) {
  return {
    code: record?.code ?? '',
    name: record?.name ?? '',
    description: record?.description ?? '',
    attributes: (record?.attributes ?? []).map((attribute) => ({
      rowId: crypto.randomUUID(),
      key: attribute.key ?? '',
      label: attribute.label ?? '',
      type: attribute.type ?? 'STRING',
      required: Boolean(attribute.required),
      enumText: (attribute.allowedValues ?? []).join('\n'),
      min: attribute.min ?? '',
      max: attribute.max ?? '',
    })),
  };
}

function makePayload(form) {
  const code = form.code.trim();
  const name = form.name.trim();
  if (!CODE_PATTERN.test(code) || !name || name.length > 100 || form.description.length > 2000) {
    throw new Error('invalidBasic');
  }

  const keys = new Set();
  const attributes = form.attributes.map((attribute) => {
    const key = attribute.key.trim();
    const label = attribute.label.trim();
    if (!KEY_PATTERN.test(key) || !label || keys.has(key) || !TYPES.includes(attribute.type)) {
      throw new Error('invalidAttribute');
    }
    keys.add(key);

    const numeric = ['INTEGER', 'DECIMAL'].includes(attribute.type);
    const min = numeric && attribute.min !== '' ? Number(attribute.min) : null;
    const max = numeric && attribute.max !== '' ? Number(attribute.max) : null;
    if ((min !== null && !Number.isFinite(min)) ||
        (max !== null && !Number.isFinite(max)) ||
        (min !== null && max !== null && min > max) ||
        (attribute.type === 'INTEGER' &&
          ((min !== null && !Number.isInteger(min)) || (max !== null && !Number.isInteger(max))))) {
      throw new Error('invalidRange');
    }

    const allowedValues = attribute.type === 'ENUM'
      ? attribute.enumText.split('\n').map((value) => value.trim()).filter(Boolean)
      : [];

    if (attribute.type === 'ENUM' &&
        (!allowedValues.length || new Set(allowedValues).size !== allowedValues.length)) {
      throw new Error('invalidEnum');
    }

    return {
      key, label, type: attribute.type, required: attribute.required,
      allowedValues, min, max,
    };
  });

  return { code, name, description: form.description.trim(), attributes };
}

function ResourceTypesList() {
  const { t } = useTranslation();
  const provider = useDataProvider();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [dialog, setDialog] = useState(null);
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [formError, setFormError] = useState(null);

  const { data = [], total = 0, isPending, error, refetch } = useGetList(
    'resourceTypes',
    { pagination: { page, perPage: PAGE_SIZE }, filter: { q: search } },
    { retry: false }
  );

  const label = (key) => t(`adminTypes.${key}`);

  function openEditor(record = null) {
    setFeedback(null);
    setFormError(null);
    setForm(toForm(record));
    setDialog({ mode: record ? 'edit' : 'create', record });
  }

  function openDelete(record) {
    setFeedback(null);
    setFormError(null);
    setDialog({ mode: 'delete', record });
  }

  function closeDialog() {
    if (!busy) setDialog(null);
  }

  function setField(key, value) {
    setForm((previous) => ({ ...previous, [key]: value }));
    setFormError(null);
  }

  function changeAttribute(rowId, patch) {
    setForm((previous) => ({
      ...previous,
      attributes: previous.attributes.map((attribute) =>
        attribute.rowId === rowId ? { ...attribute, ...patch } : attribute
      ),
    }));
    setFormError(null);
  }

  function removeAttribute(rowId) {
    setForm((previous) => ({
      ...previous,
      attributes: previous.attributes.filter((attribute) => attribute.rowId !== rowId),
    }));
    setFormError(null);
  }

  function addAttribute() {
    const attribute = newAttribute();
    setForm((previous) => ({ ...previous, attributes: [...previous.attributes, attribute] }));
  }

  async function submit(event) {
    event.preventDefault();
    if (busy || !dialog) return;

    setFormError(null);
    let payload;
    if (dialog.mode !== 'delete') {
      try {
        payload = makePayload(form);
      } catch (validationError) {
        setFormError({ key: validationError.message });
        return;
      }
    }

    setBusy(true);
    try {
      if (dialog.mode === 'create') {
        await provider.create('resourceTypes', { data: payload });
      } else if (dialog.mode === 'edit') {
        await provider.update('resourceTypes', {
          id: dialog.record.id, data: payload, previousData: dialog.record,
        });
      } else {
        await provider.delete('resourceTypes', {
          id: dialog.record.id, previousData: dialog.record,
        });
      }
      setDialog(null);
      setFeedback({ key: dialog.mode === 'delete' ? 'deleted' : 'saved' });
      if (dialog.mode === 'delete' && data.length === 1 && page > 1) {
        setPage((value) => value - 1);
      }
      refetch();
    } catch (apiError) {
      setFormError({ key: 'saveError', detail: apiError.detail || apiError.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Stack spacing={3}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="space-between" alignItems={{ xs: 'stretch', sm: 'center' }}>
        <Box>
          <Typography variant="h4" component="h1" fontWeight={700}>{t('navigation.resourceTypes')}</Typography>
          <Typography color="text.secondary">{label('description')}</Typography>
        </Box>
        <Button variant="contained" startIcon={<AddOutlined />} onClick={() => openEditor()}>
          {label('add')}
        </Button>
      </Stack>

      {feedback && <Alert severity="success" onClose={() => setFeedback(null)}>{label(feedback.key)}</Alert>}

      <TextField
        size="small"
        label={t('header.search')}
        value={search}
        onChange={(event) => { setSearch(event.target.value); setPage(1); }}
        sx={{ maxWidth: 420 }}
      />

      {isPending ? (
        <Box sx={{ display: 'grid', placeItems: 'center', py: 6 }}><CircularProgress /></Box>
      ) : error ? (
        <Alert severity="error" action={<Button color="inherit" onClick={() => refetch()}>{t('auth.retry')}</Button>}>
          {label('loadError')}
        </Alert>
      ) : data.length === 0 ? (
        <Alert severity="info">{label('empty')}</Alert>
      ) : (
        <>
          <Card variant="outlined">
            <TableContainer>
              <Table sx={{ minWidth: 650 }}>
                <TableHead>
                  <TableRow>
                    <TableCell>{label('name')}</TableCell>
                    <TableCell>{label('code')}</TableCell>
                    <TableCell>{label('attributes')}</TableCell>
                    <TableCell align="right">{label('actions')}</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {data.map((record) => (
                    <TableRow key={record.id} hover>
                      <TableCell>
                        <Typography fontWeight={600}>{record.name}</Typography>
                        {record.description && <Typography variant="caption" color="text.secondary">{record.description}</Typography>}
                      </TableCell>
                      <TableCell><Chip size="small" variant="outlined" label={record.code} /></TableCell>
                      <TableCell>
                        <Stack direction="row" spacing={0.75} useFlexGap flexWrap="wrap">
                          {(record.attributes ?? []).map((attribute) => (
                            <Chip key={attribute.key} size="small" label={attribute.label || attribute.key} />
                          ))}
                        </Stack>
                      </TableCell>
                      <TableCell align="right">
                        <Stack direction="row" justifyContent="flex-end">
                          <IconButton aria-label={label('edit')} onClick={() => openEditor(record)}><EditOutlined /></IconButton>
                          <IconButton color="error" aria-label={label('delete')} onClick={() => openDelete(record)}><DeleteOutline /></IconButton>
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

      <Dialog open={Boolean(dialog)} onClose={closeDialog} fullWidth maxWidth={dialog?.mode === 'delete' ? 'xs' : 'md'}>
        {dialog && (
          <Box component="form" onSubmit={submit}>
            <DialogTitle>{label(dialog.mode === 'create' ? 'add' : dialog.mode)}</DialogTitle>
            <DialogContent dividers>
              <Stack spacing={2}>
                {formError && (
                  <Alert severity="error">
                    {label(formError.key)}
                    {formError.detail && <Typography variant="body2">{formError.detail}</Typography>}
                  </Alert>
                )}
                {dialog.mode === 'delete' ? (
                  <Typography>{t('adminTypes.deleteConfirm', { name: dialog.record.name })}</Typography>
                ) : (
                  <>
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                      <TextField value={form.name} label={label('name')} onChange={(event) => setField('name', event.target.value)} required fullWidth disabled={busy} slotProps={{ htmlInput: { maxLength: 100 } }} />
                      <TextField value={form.code} label={label('code')} helperText={label('codeHint')} onChange={(event) => setField('code', event.target.value.toUpperCase())} required fullWidth disabled={busy} slotProps={{ htmlInput: { maxLength: 32 } }} />
                    </Stack>
                    <TextField label={label('typeDescription')} value={form.description} onChange={(event) => setField('description', event.target.value)} multiline minRows={2} fullWidth disabled={busy} slotProps={{ htmlInput: { maxLength: 2000 } }} />
                    <Divider />
                    <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                      <Typography variant="h6">{label('attributes')}</Typography>
                      <Button startIcon={<AddOutlined />} onClick={addAttribute} disabled={busy}>{label('addAttribute')}</Button>
                    </Stack>
                    {form.attributes.length === 0 && <Typography color="text.secondary" variant="body2">{label('noAttributes')}</Typography>}
                    {form.attributes.map((attribute) => (
                      <Card key={attribute.rowId} variant="outlined">
                        <CardContent>
                          <Stack spacing={2}>
                            <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5}>
                              <TextField size="small" label={label('attributeKey')} value={attribute.key} onChange={(event) => changeAttribute(attribute.rowId, { key: event.target.value })} required fullWidth disabled={busy} slotProps={{ htmlInput: { maxLength: 50 } }} />
                              <TextField size="small" label={label('attributeLabel')} value={attribute.label} onChange={(event) => changeAttribute(attribute.rowId, { label: event.target.value })} required fullWidth disabled={busy} />
                              <TextField select size="small" label={label('attributeType')} value={attribute.type} onChange={(event) => changeAttribute(attribute.rowId, { type: event.target.value, enumText: '', min: '', max: '' })} fullWidth disabled={busy}>
                                {TYPES.map((type) => <MenuItem key={type} value={type}>{t(`adminTypes.types.${type}`)}</MenuItem>)}
                              </TextField>
                            </Stack>
                            {attribute.type === 'ENUM' && (
                              <TextField label={label('allowedValues')} helperText={label('enumHint')} multiline minRows={2} value={attribute.enumText} onChange={(event) => changeAttribute(attribute.rowId, { enumText: event.target.value })} required disabled={busy} />
                            )}
                            {['INTEGER', 'DECIMAL'].includes(attribute.type) && (
                              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                                <TextField type="number" label={label('minimum')} value={attribute.min} onChange={(event) => changeAttribute(attribute.rowId, { min: event.target.value })} fullWidth disabled={busy} slotProps={{ htmlInput: { step: attribute.type === 'INTEGER' ? 1 : 'any' } }} />
                                <TextField type="number" label={label('maximum')} value={attribute.max} onChange={(event) => changeAttribute(attribute.rowId, { max: event.target.value })} fullWidth disabled={busy} slotProps={{ htmlInput: { step: attribute.type === 'INTEGER' ? 1 : 'any' } }} />
                              </Stack>
                            )}
                            <Stack direction="row" justifyContent="space-between" alignItems="center">
                              <FormControlLabel control={<Switch checked={attribute.required} onChange={(event) => changeAttribute(attribute.rowId, { required: event.target.checked })} disabled={busy} />} label={label('required')} />
                              <IconButton color="error" aria-label={label('removeAttribute')} onClick={() => removeAttribute(attribute.rowId)} disabled={busy}><DeleteOutline /></IconButton>
                            </Stack>
                          </Stack>
                        </CardContent>
                      </Card>
                    ))}
                  </>
                )}
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button onClick={closeDialog} disabled={busy}>{label('cancel')}</Button>
              <Button type="submit" variant="contained" color={dialog.mode === 'delete' ? 'error' : 'primary'} disabled={busy}>
                {label(dialog.mode === 'delete' ? 'delete' : 'save')}
              </Button>
            </DialogActions>
          </Box>
        )}
      </Dialog>
    </Stack>
  );
}

export default function AdminResourceTypesPage() {
  const { user } = useAuth();
  const accessToken = user?.access_token;
  const provider = useMemo(() => createDataProvider(accessToken), [accessToken]);

  return (
    <CoreAdminContext dataProvider={provider}>
      <ResourceTypesList />
    </CoreAdminContext>
  );
}
