import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import {
  Box,
  Stack,
  Typography,
  Button,
  Card,
  CardContent,
  Chip,
  Alert,
  CircularProgress,
  Pagination,
} from '@mui/material';

import ResourcePhoto from '../components/ResourcePhoto';
import LocationOnOutlined from '@mui/icons-material/LocationOnOutlined';

import { useResources } from '../hooks/useResources';
import { useResourceTypes } from '../hooks/useResourceTypes';
import ResourceSearchForm from '../components/ResourceSearchForm';
import { validSearchRange } from '../api/resourcesApi';

export default function ResourcesPage() {
  const { t, i18n } = useTranslation();
  const en = i18n.resolvedLanguage?.startsWith('en');
  const [searchParams, setSearchParams] = useSearchParams();
  const [resetRevision, setResetRevision] = useState(0);

  const q = searchParams.get('q') ?? '';
  const location = searchParams.get('location') ?? '';
  const typeId = searchParams.get('typeId') ?? '';
  const from = searchParams.get('from') ?? '';
  const to = searchParams.get('to') ?? '';
  const attributes = Object.fromEntries([...searchParams.entries()]
    .filter(([name]) => name.startsWith('attr.')));
  const rangeValid = validSearchRange(from, to);

  const filtersKey = new URLSearchParams(searchParams);
  filtersKey.delete('page');
  filtersKey.sort();

  const {
    resourceTypes,
    isLoading: typesLoading,
    error: typesError,
  } = useResourceTypes();

  const requestedPage = Number(searchParams.get('page') ?? 0);

  const page =
    Number.isSafeInteger(requestedPage) && requestedPage >= 0
      ? requestedPage
      : 0;

  const {
    resources,
    totalElements,
    totalPages,
    error,
    isLoading,
    reload,
  } = useResources({ q, location, typeId, from, to, attributes, page, size: 12, enabled: rangeValid });

  const clearFilters = () => {
    setResetRevision((value) => value + 1);
    setSearchParams(new URLSearchParams());
  };

  const handlePageChange = (_, value) => {
    const params = new URLSearchParams(searchParams);

    params.set('page', String(value - 1));
    setSearchParams(params);
  };

  return (
    <Stack spacing={3}>
      <Typography variant="h4" component="h1" fontWeight={700}>
        {t('navigation.resources')}
      </Typography>

      <ResourceSearchForm
        key={`${filtersKey.toString()}:${resetRevision}`}
        searchParams={searchParams}
        resourceTypes={resourceTypes}
        typesLoading={typesLoading}
        typesError={typesError}
        onSearch={setSearchParams}
        onClear={clearFilters}
      />

      {!rangeValid ? (
        <Alert severity="warning">
          {en
            ? 'Invalid date range in the URL. Correct or clear the dates.'
            : 'Nieprawidłowy zakres dat w adresie URL. Popraw lub wyczyść daty.'}
        </Alert>
      ) : isLoading ? (
        <Box sx={{ display: 'grid', placeItems: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      ) : error ? (
        <Alert
          severity="error"
          action={
            <Button color="inherit" onClick={reload}>
              {t('auth.retry')}
            </Button>
          }
        >
          {error.status && error.status < 500 && typeof error.detail === 'string' && error.detail
            ? error.detail : t('resources.loadError')}
          {error.status ? ` (${error.status})` : ''}
        </Alert>
      ) : (
        <>
          <Typography color="text.secondary" variant="body2">
            {t('resources.results', { count: totalElements })}
          </Typography>

          {resources.length === 0 ? (
            <Alert severity="info">
              {t('resources.empty')}
            </Alert>
          ) : (
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: '1fr',
                  sm: 'repeat(2, minmax(0, 1fr))',
                  lg: 'repeat(3, minmax(0, 1fr))',
                },
                gap: 2,
              }}
            >
              {resources.map((resource) => (
                <Card key={resource.id} variant="outlined">
                  <CardContent>
                    <Stack spacing={2}>
                     <ResourcePhoto resource={resource} height={160} />

                      <Typography variant="h6" component="h2">
                        {resource.name}
                      </Typography>

                      {resource.type?.name && (
                        <Typography
                          color="text.secondary"
                          variant="body2"
                        >
                          {resource.type.name}
                        </Typography>
                      )}

                      {resource.location && (
                        <Stack
                          direction="row"
                          spacing={1}
                          sx={{ alignItems: 'center' }}
                        >
                          <LocationOnOutlined fontSize="small" />

                          <Typography variant="body2">
                            {resource.location}
                          </Typography>
                        </Stack>
                      )}

                      {resource.description && (
                        <Typography variant="body2">
                          {resource.description}
                        </Typography>
                      )}

                      {resource.requiresApproval && (
                        <Chip
                          size="small"
                          color="warning"
                          label={t('resources.requiresApproval')}
                        />
                      )}

                      {resource.checkInRequired && (
                        <Chip
                          size="small"
                          variant="outlined"
                          label={t('resources.checkInRequired')}
                        />
                      )}

                      <Button
                        component={Link}
                        to={`/resources/${resource.id}`}
                        variant="contained"
                        fullWidth
                      >
                        {t('resources.details')}
                      </Button>
                    </Stack>
                  </CardContent>
                </Card>
              ))}
            </Box>
          )}

          {totalPages > 1 && (
            <Box sx={{ display: 'flex', justifyContent: 'center' }}>
              <Pagination
                count={totalPages}
                page={Math.min(page + 1, totalPages)}
                onChange={handlePageChange}
                color="primary"
              />
            </Box>
          )}
        </>
      )}
    </Stack>
  );
}
