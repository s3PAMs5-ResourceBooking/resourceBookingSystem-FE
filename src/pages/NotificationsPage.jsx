import { useState } from 'react';
import { useAuth } from 'react-oidc-context';
import { useTranslation } from 'react-i18next';

import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  Pagination,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';

import NotificationsOutlined from '@mui/icons-material/NotificationsOutlined';
import DoneAllOutlined from '@mui/icons-material/DoneAllOutlined';
import DoneOutlined from '@mui/icons-material/DoneOutlined';

import { useNotifications } from '../hooks/useNotifications';
import { useUnreadCount } from '../hooks/useUnreadCount';
import {
  markNotificationRead,
  markAllNotificationsRead,
} from '../api/notificationsApi';

const PAGE_SIZE = 10;

export default function NotificationsPage() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const accessToken = user?.access_token;

  const [unread, setUnread] = useState(false);
  const [page, setPage] = useState(0);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState(false);

  const unreadCount = useUnreadCount();
  const { notifications, totalPages, error, isLoading, reload } =
    useNotifications({ unread, page, size: PAGE_SIZE });

  const dateFormatter = new Intl.DateTimeFormat(
    i18n.resolvedLanguage,
    { dateStyle: 'medium', timeStyle: 'short' }
  );

  async function handleRead(id) {
    if (!accessToken || busy) return;

    setBusy(true);
    setActionError(false);

    try {
      await markNotificationRead(accessToken, id);
      if (unread && notifications.length === 1 && page > 0) {
        setPage((value) => value - 1);
      }
      reload();
    } catch {
      setActionError(true);
    } finally {
      setBusy(false);
    }
  }

  async function handleReadAll() {
    if (!accessToken || busy) return;

    setBusy(true);
    setActionError(false);

    try {
      await markAllNotificationsRead(accessToken);
      if (unread) setPage(0);
      reload();
    } catch {
      setActionError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Stack spacing={3}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        alignItems={{ xs: 'stretch', sm: 'center' }}
        justifyContent="space-between"
        spacing={2}
      >
        <Box>
          <Typography variant="h4" component="h1" fontWeight={700}>
            {t('navigation.notifications')}
          </Typography>
          <Typography color="text.secondary">
            {t('notifications.description')}
          </Typography>
        </Box>

        <Button
          variant="outlined"
          startIcon={<DoneAllOutlined />}
          onClick={handleReadAll}
          disabled={!accessToken || busy || unreadCount === 0}
        >
          {t('notifications.markAllRead')}
        </Button>
      </Stack>

      {actionError && (
        <Alert severity="error" onClose={() => setActionError(false)}>
          {t('notifications.updateError')}
        </Alert>
      )}

      <Card variant="outlined">
        <CardContent>
          <Stack spacing={2}>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              alignItems={{ xs: 'flex-start', sm: 'center' }}
              justifyContent="space-between"
              spacing={1}
            >
              <ToggleButtonGroup
                exclusive
                size="small"
                value={unread ? 'unread' : 'all'}
                onChange={(_, value) => {
                  if (!value) return;
                  setUnread(value === 'unread');
                  setPage(0);
                }}
                aria-label={t('navigation.notifications')}
                disabled={busy}
              >
                <ToggleButton value="all">{t('notifications.all')}</ToggleButton>
                <ToggleButton value="unread">{t('notifications.unread')}</ToggleButton>
              </ToggleButtonGroup>
              {unreadCount !== null && (
                <Chip
                  size="small"
                  color={unreadCount > 0 ? 'primary' : 'default'}
                  label={t('notifications.unreadCount', { count: unreadCount })}
                />
              )}
            </Stack>

            {isLoading ? (
              <Box sx={{ display: 'grid', placeItems: 'center', py: 4 }}>
                <CircularProgress size={28} />
              </Box>
            ) : error ? (
              <Alert
                severity="error"
                action={<Button color="inherit" size="small" onClick={reload}>{t('dashboard.retry')}</Button>}
              >
                {t('dashboard.notificationsLoadError')}
              </Alert>
            ) : notifications.length === 0 ? (
              <Stack spacing={1} alignItems="center" sx={{ py: 5 }}>
                <NotificationsOutlined color="disabled" sx={{ fontSize: 40 }} />
                <Typography color="text.secondary">
                  {t(unread ? 'notifications.noUnread' : 'dashboard.noNotifications')}
                </Typography>
              </Stack>
            ) : (
              <Stack spacing={1.5} divider={<Divider flexItem />}>
                {notifications.map((notification) => (
                  <Stack
                    key={notification.id}
                    direction={{ xs: 'column', sm: 'row' }}
                    alignItems={{ xs: 'stretch', sm: 'flex-start' }}
                    spacing={1.5}
                    sx={{ py: 1 }}
                  >
                    <Stack direction="row" spacing={1.5} sx={{ flex: 1, minWidth: 0 }}>
                      <NotificationsOutlined color={notification.read ? 'disabled' : 'primary'} />
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Stack direction="row" alignItems="center" spacing={1} useFlexGap flexWrap="wrap">
                          <Typography fontWeight={notification.read ? 400 : 700}>
                            {notification.title}
                          </Typography>
                          {!notification.read && (
                            <Chip size="small" color="primary" label={t('notifications.unread')} />
                          )}
                        </Stack>
                        <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>
                          {notification.body}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {dateFormatter.format(new Date(notification.createdAt))}
                        </Typography>
                      </Box>
                    </Stack>
                    {!notification.read && (
                      <Button
                        size="small"
                        startIcon={<DoneOutlined />}
                        onClick={() => handleRead(notification.id)}
                        disabled={busy}
                      >
                        {t('notifications.markRead')}
                      </Button>
                    )}
                  </Stack>
                ))}
              </Stack>
            )}

            {!isLoading && !error && totalPages > 1 && (
              <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                <Pagination
                  count={totalPages}
                  page={page + 1}
                  onChange={(_, value) => setPage(value - 1)}
                  disabled={busy}
                  color="primary"
                />
              </Box>
            )}
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  );
}
