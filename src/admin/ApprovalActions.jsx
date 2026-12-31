import { useState } from 'react';
import { useUpdate } from 'react-admin';
import { useTranslation } from 'react-i18next';

import {
  Stack,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Alert,
  Typography,
} from '@mui/material';

import CheckOutlined from '@mui/icons-material/CheckOutlined';
import CloseOutlined from '@mui/icons-material/CloseOutlined';

export default function ApprovalActions({
  reservation,
  onSuccess,
}) {
  const { t } = useTranslation();

  const [action, setAction] = useState(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState(false);

  const [update, { isPending }] = useUpdate();

  const handleClose = () => {
    if (isPending) return;

    setAction(null);
    setReason('');
    setError(false);
  };

  const handleConfirm = () => {
    setError(false);

    update(
      'approvals',
      {
        id: reservation.id,
        data: {
          status: action,
          reason: reason.trim(),
        },
        previousData: reservation,
      },
      {
        mutationMode: 'pessimistic',
        onSuccess: () => {
          setAction(null);
          setReason('');
          onSuccess();
        },
        onError: () => {
          setError(true);
        },
      }
    );
  };

  return (
    <>
      <Stack direction="row" spacing={1}>
        <Button
          variant="contained"
          color="success"
          startIcon={<CheckOutlined />}
          onClick={() => setAction('APPROVED')}
          disabled={isPending}
        >
          {t('approvals.approve')}
        </Button>

        <Button
          variant="outlined"
          color="error"
          startIcon={<CloseOutlined />}
          onClick={() => setAction('REJECTED')}
          disabled={isPending}
        >
          {t('approvals.reject')}
        </Button>
      </Stack>

      <Dialog
        open={Boolean(action)}
        onClose={handleClose}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>
          {action === 'APPROVED'
            ? t('approvals.confirmApprove')
            : t('approvals.confirmReject')}
        </DialogTitle>

        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Typography fontWeight={600}>
              {reservation.resource?.name}
            </Typography>

            <Typography>
              {reservation.title}
            </Typography>

            {action === 'REJECTED' && (
              <TextField
                label={t('approvals.reason')}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                multiline
                minRows={3}
                required
                fullWidth
                disabled={isPending}
              />
            )}

            {error && (
              <Alert severity="error">
                {t('approvals.actionError')}
              </Alert>
            )}
          </Stack>
        </DialogContent>

        <DialogActions>
          <Button onClick={handleClose} disabled={isPending}>
            {t('approvals.cancel')}
          </Button>

          <Button
            variant="contained"
            color={action === 'APPROVED' ? 'success' : 'error'}
            onClick={handleConfirm}
            disabled={
              isPending ||
              error ||
              (action === 'REJECTED' && !reason.trim())
            }
          >
            {t('approvals.confirm')}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}