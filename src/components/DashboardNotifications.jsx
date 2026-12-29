import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import {
  Box,
  Card,
  CardContent,
  Typography,
  Stack,
  Divider,
  Button,
  Alert,
  CircularProgress,
} from '@mui/material';

import NotificationsOutlined from '@mui/icons-material/NotificationsOutlined';

import { useNotifications } from '../hooks/useNotifications';

export default function DashboardNotifications() {
  const { t, i18n } = useTranslation();

  const {
    notifications,
    isLoading,
    error,
    reload,
  } = useNotifications({ size: 5 });

  const dateFormatter = new Intl.DateTimeFormat(
    i18n.resolvedLanguage,
    {
      dateStyle: 'medium',
      timeStyle: 'short',
    }
  );

  return (
    <Card variant="outlined">
      <CardContent>
        <Stack spacing={2}>
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 1,
            }}
          >
            <Typography variant="h6" component="h2" fontWeight={700}>
              {t('navigation.notifications')}
            </Typography>

            <Button component={Link} to="/notifications" size="small">
              {t('common.seeAll')}
            </Button>
          </Box>

          {isLoading ? (
            <Box sx={{ display: 'grid', placeItems: 'center', py: 2 }}>
              <CircularProgress size={24} />
            </Box>
          ) : error ? (
            <Alert
              severity="warning"
              action={
                <Button color="inherit" size="small" onClick={reload}>
                  {t('dashboard.retry')}
                </Button>
              }
            >
              {t('dashboard.notificationsLoadError')}
            </Alert>
          ) : notifications.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              {t('dashboard.noNotifications')}
            </Typography>
          ) : (
            <Stack spacing={1.5} divider={<Divider flexItem />}>
              {notifications.map((notification) => (
                <Stack
                  key={notification.id}
                  direction="row"
                  spacing={1.5}
                  alignItems="flex-start"
                >
                  <Box
                    sx={{
                      color: notification.read
                        ? 'text.secondary'
                        : 'primary.main',
                    }}
                  >
                    <NotificationsOutlined />
                  </Box>

                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography
                      variant="body2"
                      fontWeight={notification.read ? 400 : 700}
                    >
                      {notification.title}
                    </Typography>

                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{ overflowWrap: 'anywhere' }}
                    >
                      {notification.body}
                    </Typography>

                    <Typography variant="caption" color="text.secondary">
                      {dateFormatter.format(
                        new Date(notification.createdAt)
                      )}
                    </Typography>
                  </Box>
                </Stack>
              ))}
            </Stack>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}