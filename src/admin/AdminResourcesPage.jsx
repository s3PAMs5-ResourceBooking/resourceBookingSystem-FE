import { useMemo, useState } from 'react';
import { useAuth } from 'react-oidc-context';
import { useTranslation } from 'react-i18next';

import {
  CoreAdminContext,
  useGetList,
} from 'react-admin';

import {
  Box,
  Stack,
  Typography,
  Card,
  Button,
  TextField,
  MenuItem,
  Chip,
  Alert,
  CircularProgress,
  Pagination,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';

import SearchOutlined from '@mui/icons-material/SearchOutlined';
import ResourcePhotosDialog from './ResourcePhotosDialog';
import ResourceEditor from './ResourceEditor';
import ResourceStatusAction from './ResourceStatusAction';
import ResourceWaitlistDialog from './ResourceWaitlistDialog';

import { createDataProvider } from './dataProvider';
import { useResourceTypes } from '../hooks/useResourceTypes';

function AdminResourcesList() {
  const { t } = useTranslation();

  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({});

  const perPage = 10;

  const {
    resourceTypes,
    isLoading: typesLoading,
    error: typesError,
  } = useResourceTypes();

  const {
    data = [],
    total = 0,
    isPending,
    error,
    refetch,
  } = useGetList(
    'resources',
    {
      pagination: { page, perPage },
      filter: filters,
    },
    { retry: false }
  );

  const handleSearch = (event) => {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);

    setFilters({
      q: String(formData.get('q') ?? '').trim(),
      location: String(formData.get('location') ?? '').trim(),
      typeId: String(formData.get('typeId') ?? ''),
    });

    setPage(1);
  };

  return (
    <Stack spacing={3}>
      <Typography variant="h4" component="h1" fontWeight={700}>
        {t('navigation.adminResources')}
      </Typography>
      <Box>
  <ResourceEditor
    resourceTypes={resourceTypes}
    onChange={refetch}
  />
</Box>

      <Box
        component="form"
        onSubmit={handleSearch}
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            sm: 'repeat(2, minmax(0, 1fr))',
            lg: 'repeat(3, minmax(0, 1fr)) auto',
          },
          gap: 2,
        }}
      >
        <TextField
          name="q"
          label={t('resources.search')}
          size="small"
        />

        <TextField
          name="location"
          label={t('resources.location')}
          size="small"
        />

        <TextField
          select
          name="typeId"
          label={t('resources.category')}
          defaultValue=""
          size="small"
          disabled={typesLoading}
          error={Boolean(typesError)}
          helperText={
            typesError
              ? t('dashboard.resourceTypesLoadError')
              : undefined
          }
        >
          <MenuItem value="">
            {t('resources.allCategories')}
          </MenuItem>

          {resourceTypes.map((type) => (
            <MenuItem key={type.id} value={type.id}>
              {type.name}
            </MenuItem>
          ))}
        </TextField>

        <Button
          type="submit"
          variant="contained"
          startIcon={<SearchOutlined />}
        >
          {t('header.search')}
        </Button>
      </Box>

      {isPending ? (
        <Box sx={{ display: 'grid', placeItems: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      ) : error ? (
        <Alert
          severity="error"
          action={
            <Button color="inherit" onClick={() => refetch()}>
              {t('auth.retry')}
            </Button>
          }
        >
          {t('resources.loadError')}
          {error.status ? ` (${error.status})` : ''}
        </Alert>
      ) : (
        <>
          <Typography variant="body2" color="text.secondary">
            {t('resources.results', { count: total })}
          </Typography>

          {data.length === 0 ? (
            <Alert severity="info">
              {t('resources.empty')}
            </Alert>
          ) : (
            <Card variant="outlined">
              <TableContainer>
                <Table sx={{ minWidth: 650 }}>
                  <TableHead>
                    <TableRow>
                      <TableCell>
                        {t('adminResources.name')}
                      </TableCell>

                      <TableCell>
                        {t('resources.category')}
                      </TableCell>

                      <TableCell>
                        {t('resources.location')}
                      </TableCell>

                      <TableCell>
                        {t('adminResources.status')}
                      </TableCell>

                      <TableCell>
                        {t('adminResources.approval')}
                      </TableCell>

                      <TableCell>
                        {t('adminResources.checkIn')}
                      </TableCell>
                      <TableCell>
  {t('resourcePhotos.title')}
</TableCell>
<TableCell>
  {t('adminResources.edit')}
</TableCell>
                    </TableRow>
                  </TableHead>

                  <TableBody>
                    {data.map((resource) => (
                      <TableRow key={resource.id} hover>
                        <TableCell>
                          <Typography
                            variant="body2"
                            fontWeight={600}
                          >
                            {resource.name}
                          </Typography>
                        </TableCell>

                        <TableCell>
                          {resource.type?.name ?? '—'}
                        </TableCell>

                        <TableCell>
                          {resource.location || '—'}
                        </TableCell>

                        <TableCell>
                          <Chip
                            size="small"
                            variant="outlined"
                            color={
                              resource.active ? 'success' : 'error'
                            }
                            label={
                              resource.active
                                ? t('adminResources.active')
                                : t('adminResources.inactive')
                            }
                          />
                        </TableCell>

                        <TableCell>
                          {resource.requiresApproval
                            ? t('adminResources.yes')
                            : t('adminResources.no')}
                        </TableCell>

                        <TableCell>
                          {resource.checkInRequired
                            ? t('adminResources.yes')
                            : t('adminResources.no')}
                        </TableCell>
                        <TableCell>
  <ResourcePhotosDialog
    resource={resource}
    onChange={refetch}
  />
  
</TableCell>
<TableCell>
  <Stack direction="row" spacing={1}>
    <ResourceEditor
      resource={resource}
      resourceTypes={resourceTypes}
      onChange={refetch}
    />

    <ResourceStatusAction
      resource={resource}
      onChange={refetch}
    />
    <ResourceWaitlistDialog resource={resource} />
  </Stack>
</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Card>
          )}

          {total > perPage && (
            <Box sx={{ display: 'flex', justifyContent: 'center' }}>
              <Pagination
                count={Math.ceil(total / perPage)}
                page={page}
                onChange={(_, value) => setPage(value)}
                color="primary"
              />
            </Box>
          )}
        </>
      )}
    </Stack>
  );
}

export default function AdminResourcesPage() {
  const { user } = useAuth();
  const accessToken = user?.access_token;

  const dataProvider = useMemo(
    () => createDataProvider(accessToken),
    [accessToken]
  );

  return (
    <CoreAdminContext dataProvider={dataProvider}>
      <AdminResourcesList />
    </CoreAdminContext>
  );
}