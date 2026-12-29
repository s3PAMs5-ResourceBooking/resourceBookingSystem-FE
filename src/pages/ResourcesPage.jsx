import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import {
  Box,
  Stack,
  Typography,
  TextField,
  Button,
  Card,
  CardContent,
  Chip,
  Alert,
  CircularProgress,
  Pagination,
} from '@mui/material';

import SearchOutlined from '@mui/icons-material/SearchOutlined';
import Inventory2Outlined from '@mui/icons-material/Inventory2Outlined';
import LocationOnOutlined from '@mui/icons-material/LocationOnOutlined';

import { useResources } from '../hooks/useResources';

export default function ResourcesPage() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();

  const q = searchParams.get('q') ?? '';
  const location = searchParams.get('location') ?? '';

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
  } = useResources({ q, location, page, size: 12 });

  const handleSearch = (event) => {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const params = new URLSearchParams();

    const query = String(formData.get('q') ?? '').trim();
    const place = String(formData.get('location') ?? '').trim();

    if (query) params.set('q', query);
    if (place) params.set('location', place);

    setSearchParams(params);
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

      <Box
        key={JSON.stringify([q, location])}
        component="form"
        onSubmit={handleSearch}
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            sm: '1fr 1fr auto',
          },
          gap: 2,
        }}
      >
        <TextField
          name="q"
          label={t('resources.search')}
          defaultValue={q}
          size="small"
        />

        <TextField
          name="location"
          label={t('resources.location')}
          defaultValue={location}
          size="small"
        />

        <Button
          type="submit"
          variant="contained"
          startIcon={<SearchOutlined />}
        >
          {t('header.search')}
        </Button>
      </Box>

      {isLoading ? (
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
          {t('resources.loadError')}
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
                      <Box
                        sx={{
                          height: 110,
                          display: 'grid',
                          placeItems: 'center',
                          bgcolor: 'action.hover',
                          color: 'primary.main',
                          borderRadius: 2,
                        }}
                      >
                        <Inventory2Outlined fontSize="large" />
                      </Box>

                      <Typography variant="h6" component="h2">
                        {resource.name}
                      </Typography>

                      {resource.type?.name && (
                        <Typography color="text.secondary" variant="body2">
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