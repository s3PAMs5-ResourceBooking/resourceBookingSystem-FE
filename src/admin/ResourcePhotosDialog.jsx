import { useState } from 'react';
import { useAuth } from 'react-oidc-context';
import { useTranslation } from 'react-i18next';

import {
  Box,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Stack,
  Typography,
  Alert,
  CircularProgress,
} from '@mui/material';

import PhotoLibraryOutlined from '@mui/icons-material/PhotoLibraryOutlined';
import CloudUploadOutlined from '@mui/icons-material/CloudUploadOutlined';
import DeleteOutlined from '@mui/icons-material/DeleteOutlined';

import ResourcePhoto from '../components/ResourcePhoto';

import {
  uploadResourcePhoto,
  deleteResourcePhoto,
} from '../api/resourcePhotosApi';

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
];

export default function ResourcePhotosDialog({
  resource,
  onChange,
}) {
  const { t } = useTranslation();
  const { user } = useAuth();

  const [open, setOpen] = useState(false);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [photoToDelete, setPhotoToDelete] = useState(null);

  const clearFile = () => {
    if (preview) {
      URL.revokeObjectURL(preview);
    }

    setFile(null);
    setPreview(null);
  };

  const handleClose = () => {
    if (busy) return;

    clearFile();
    setFeedback(null);
    setPhotoToDelete(null);
    setOpen(false);
  };

  const handleFileChange = (event) => {
    const selectedFile = event.target.files?.[0];

    event.target.value = '';

    if (!selectedFile) return;

    clearFile();
    setFeedback(null);

    if (!ALLOWED_TYPES.includes(selectedFile.type)) {
      setFeedback({
        severity: 'error',
        key: 'resourcePhotos.invalidType',
      });

      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setFeedback({
        severity: 'error',
        key: 'resourcePhotos.tooLarge',
      });

      return;
    }

    setFile(selectedFile);
    setPreview(URL.createObjectURL(selectedFile));
  };

  const handleUpload = async () => {
    if (!file || busy) return;

    setBusy(true);
    setFeedback(null);

    try {
      await uploadResourcePhoto(
        user?.access_token,
        resource.id,
        file
      );

      clearFile();

      setFeedback({
        severity: 'success',
        key: 'resourcePhotos.uploadSuccess',
      });

      await onChange();
    } catch (error) {
      setFeedback({
        severity: 'error',
        key: 'resourcePhotos.uploadError',
        status: error.status,
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!photoToDelete || busy) return;

    setBusy(true);
    setFeedback(null);

    try {
      await deleteResourcePhoto(
        user?.access_token,
        resource.id,
        photoToDelete.id
      );

      setFeedback({
        severity: 'success',
        key: 'resourcePhotos.deleteSuccess',
      });

      await onChange();
    } catch (error) {
      setFeedback({
        severity: 'error',
        key: 'resourcePhotos.deleteError',
        status: error.status,
      });
    } finally {
      setPhotoToDelete(null);
      setBusy(false);
    }
  };

  return (
    <>
      <Button
        size="small"
        variant="outlined"
        startIcon={<PhotoLibraryOutlined />}
        onClick={() => setOpen(true)}
      >
        {t('resourcePhotos.title')}
        {' '}
        ({resource.photos?.length ?? 0})
      </Button>

      <Dialog
        open={open}
        onClose={handleClose}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>
          {t('resourcePhotos.title')} — {resource.name}
        </DialogTitle>

        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {feedback && (
              <Alert severity={feedback.severity}>
                {t(feedback.key)}
                {feedback.status ? ` (${feedback.status})` : ''}
              </Alert>
            )}

            <Button
              component="label"
              variant="outlined"
              startIcon={<CloudUploadOutlined />}
              disabled={busy}
            >
              {t('resourcePhotos.select')}

              <input
                hidden
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                disabled={busy}
              />
            </Button>

            <Typography variant="caption" color="text.secondary">
              JPEG, PNG, WebP — max. 5 MB
            </Typography>

            {preview && (
              <Stack spacing={1}>
                <Box
                  component="img"
                  src={preview}
                  alt={t('resourcePhotos.preview')}
                  sx={{
                    width: '100%',
                    maxHeight: 220,
                    objectFit: 'contain',
                    borderRadius: 2,
                    bgcolor: 'action.hover',
                  }}
                />

                <Typography variant="body2">
                  {file?.name}
                </Typography>

                <Button
                  variant="contained"
                  onClick={handleUpload}
                  disabled={busy}
                >
                  {t('resourcePhotos.upload')}
                </Button>
              </Stack>
            )}

            {busy && (
              <Box sx={{ display: 'grid', placeItems: 'center' }}>
                <CircularProgress size={24} />
              </Box>
            )}

            {!resource.photos?.length ? (
              <Typography variant="body2" color="text.secondary">
                {t('resourcePhotos.empty')}
              </Typography>
            ) : (
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: {
                    xs: '1fr',
                    sm: 'repeat(2, minmax(0, 1fr))',
                  },
                  gap: 2,
                }}
              >
                {resource.photos.map((photo) => (
                  <Stack key={photo.id} spacing={1}>
                    <ResourcePhoto
                      resource={resource}
                      photo={photo}
                      height={140}
                    />

                    <Button
                      color="error"
                      size="small"
                      startIcon={<DeleteOutlined />}
                      onClick={() => setPhotoToDelete(photo)}
                      disabled={busy}
                    >
                      {t('resourcePhotos.delete')}
                    </Button>
                  </Stack>
                ))}
              </Box>
            )}
          </Stack>
        </DialogContent>

        <DialogActions>
          <Button onClick={handleClose} disabled={busy}>
            {t('resourcePhotos.close')}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={Boolean(photoToDelete)}
        onClose={() => {
          if (!busy) setPhotoToDelete(null);
        }}
      >
        <DialogTitle>
          {t('resourcePhotos.confirmDelete')}
        </DialogTitle>

        <DialogActions>
          <Button
            onClick={() => setPhotoToDelete(null)}
            disabled={busy}
          >
            {t('approvals.cancel')}
          </Button>

          <Button
            color="error"
            variant="contained"
            onClick={handleDelete}
            disabled={busy}
          >
            {t('resourcePhotos.delete')}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}