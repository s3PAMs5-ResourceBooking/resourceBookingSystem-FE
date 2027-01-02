import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from 'react-oidc-context';
import { useTranslation } from 'react-i18next';

import {
  Alert, Box, Button, ButtonBase, Card, CardContent, Chip,
  CircularProgress, Dialog, IconButton, Stack, Typography,
} from '@mui/material';

import ArrowBackOutlined from '@mui/icons-material/ArrowBackOutlined';
import ChevronLeft from '@mui/icons-material/ChevronLeft';
import ChevronRight from '@mui/icons-material/ChevronRight';
import CloseOutlined from '@mui/icons-material/CloseOutlined';
import ZoomInOutlined from '@mui/icons-material/ZoomInOutlined';

import { getResource } from '../api/resourcesApi';
import ReservationForm from '../components/ReservationForm';
import ResourcePhoto from '../components/ResourcePhoto';
import ResourceFacts from '../components/ResourceFacts';
import ResourceOccupancy from '../components/ResourceOccupancy';

const focusStyle = {
  '&.Mui-focusVisible': {
    outline: '3px solid',
    outlineColor: 'primary.main',
    outlineOffset: '-3px',
  },
};

function ResourceGallery({ resource }) {
  const { t, i18n } = useTranslation();
  const [selectedId, setSelectedId] = useState(null);
  const [open, setOpen] = useState(false);
  const photos = resource.photos ?? [];
  const count = photos.length;
  const index = Math.max(0, photos.findIndex((item) => item.id === selectedId));
  const english = i18n.resolvedLanguage?.startsWith('en');
  const label = (n) => resource.name + ' — ' + t('resourcePhotos.title') +
    ' ' + (n + 1) + '/' + count;

  if (!count) {
    return <ResourcePhoto resource={resource} height={140} />;
  }

  const move = (step) => {
    setSelectedId(photos[(index + step + count) % count].id);
  };

  const handleKeyDown = (event) => {
    if (count < 2) return;
    if (event.key === 'ArrowLeft') move(-1);
    if (event.key === 'ArrowRight') move(1);
  };

  return (
    <Stack spacing={1} sx={{ minWidth: 0 }}>
      <ButtonBase
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={t('resourcePhotos.preview') + ' — ' + label(index)}
        sx={{
          width: '100%',
          borderRadius: 2,
          overflow: 'hidden',
          ...focusStyle,
        }}
      >
        <ResourcePhoto
          resource={resource}
          photo={photos[index]}
          height="clamp(170px, 30dvh, 360px)"
        />
        <Box
          component="span"
          sx={{
            position: 'absolute', right: 10, bottom: 10,
            display: 'flex', alignItems: 'center', gap: 0.75,
            px: 1, py: 0.5, borderRadius: 2, color: '#fff',
            bgcolor: 'rgba(0,0,0,0.72)', fontSize: 13,
          }}
        >
          {count > 1 && (index + 1) + '/' + count}
          <ZoomInOutlined fontSize="small" />
        </Box>
      </ButtonBase>

      {count > 1 && (
        <Box sx={{ display: 'flex', gap: 1, overflowX: 'auto', pb: 0.5 }}>
          {photos.map((photo, n) => (
            <ButtonBase
              key={photo.id}
              onClick={() => setSelectedId(photo.id)}
              aria-label={label(n)}
              aria-pressed={index === n}
              sx={{
                width: 84, flexShrink: 0, borderRadius: 1.5,
                border: '2px solid', p: '2px',
                borderColor: index === n ? 'primary.main' : 'divider',
                ...focusStyle,
              }}
            >
              <ResourcePhoto
                resource={resource}
                photo={photo}
                height={52}
                borderRadius={1}
              />
            </ButtonBase>
          ))}
        </Box>
      )}

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        onKeyDown={handleKeyDown}
        fullWidth
        maxWidth="lg"
        aria-label={label(index)}
        slotProps={{
          paper: {
            sx: { m: 1, width: 'calc(100% - 16px)', maxHeight: '95dvh' },
          },
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, p: 1 }}>
          <Typography noWrap sx={{ flex: 1, pl: 1 }} fontWeight={600}>
            {resource.name}
          </Typography>
          {count > 1 && (
            <>
              <IconButton
                aria-label={t('resourcePhotos.previous', {
                  defaultValue: english ? 'Previous photo' : 'Poprzednie zdjęcie',
                })}
                onClick={() => move(-1)}
              >
                <ChevronLeft />
              </IconButton>
              <Typography variant="body2" aria-live="polite">
                {index + 1}/{count}
              </Typography>
              <IconButton
                aria-label={t('resourcePhotos.next', {
                  defaultValue: english ? 'Next photo' : 'Następne zdjęcie',
                })}
                onClick={() => move(1)}
              >
                <ChevronRight />
              </IconButton>
            </>
          )}
          <IconButton
            aria-label={t('resourcePhotos.close')}
            onClick={() => setOpen(false)}
          >
            <CloseOutlined />
          </IconButton>
        </Box>
        <Box sx={{ bgcolor: 'action.hover', '& img': { objectFit: 'contain' } }}>
          <ResourcePhoto
            resource={resource}
            photo={photos[index]}
            height="min(76dvh, calc(95dvh - 64px))"
            borderRadius={0}
          />
        </Box>
      </Dialog>
    </Stack>
  );
}

export default function ResourceDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { t } = useTranslation();
  const accessToken = user?.access_token;
  const [result, setResult] = useState(null);
  const [occupancyRevision, setOccupancyRevision] = useState(0);

  useEffect(() => {
    if (!accessToken) return;

    const controller = new AbortController();
    getResource(accessToken, id, controller.signal)
      .then((resource) => {
        if (!controller.signal.aborted) {
          setResult({ id, resource, error: null });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setResult({ id, resource: null, error });
        }
      });

    return () => controller.abort();
  }, [accessToken, id]);

  const current = result?.id === id ? result : null;
  const resource = current?.resource;

  return (
    <Stack spacing={3}>
      <Box>
        <Button component={Link} to="/resources" startIcon={<ArrowBackOutlined />}>
          {t('resources.back')}
        </Button>
      </Box>

      {!current ? (
        <Box sx={{ display: 'grid', placeItems: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      ) : current.error ? (
        <Alert severity="error">
          {t('resources.detailError')}
          {current.error.status ? ' (' + current.error.status + ')' : ''}
        </Alert>
      ) : resource ? (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: 'minmax(0, 1fr)',
              lg: 'minmax(0, 3fr) minmax(0, 2fr)',
            },
            gap: 3,
            alignItems: 'start',
          }}
        >
          <Card variant="outlined" sx={{ minWidth: 0 }}>
            <CardContent>
              <Stack spacing={2} sx={{ overflowWrap: 'anywhere' }}>
                <Typography variant="h4" component="h1" fontWeight={700}>
                  {resource.name}
                </Typography>
                <ResourceGallery key={resource.id} resource={resource} />
                <Typography color="text.secondary">
                  {resource.type?.name}
                </Typography>
                {resource.location && <Typography>{resource.location}</Typography>}
                {resource.description && <Typography>{resource.description}</Typography>}
                {resource.requiresApproval && (
                  <Chip color="warning" label={t('resources.requiresApproval')} />
                )}
                {resource.checkInRequired && (
                  <Chip variant="outlined" label={t('resources.checkInRequired')} />
                )}
                <ResourceFacts resource={resource} />
              </Stack>
            </CardContent>
          </Card>

          {resource.active === false ? (
            <Alert severity="warning">{t('resources.inactive')}</Alert>
          ) : (
            <Stack spacing={2} sx={{ minWidth: 0 }}>
              <ResourceOccupancy
                key={resource.id}
                resourceId={resource.id}
                revision={occupancyRevision}
              />
              <ReservationForm
                key={resource.id}
                resourceId={resource.id}
                minAdvanceMin={resource.minAdvanceMin}
                maxDurationMin={resource.maxDurationMin}
                onOccupancyChange={() => setOccupancyRevision((value) => value + 1)}
              />
            </Stack>
          )}
        </Box>
      ) : null}
    </Stack>
  );
}
