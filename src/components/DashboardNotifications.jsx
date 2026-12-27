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
} from '@mui/material';

import NotificationsOutlined from '@mui/icons-material/NotificationsOutlined';
import FactCheckOutlined from '@mui/icons-material/FactCheckOutlined';
import AccessTimeOutlined from '@mui/icons-material/AccessTimeOutlined';
import GroupsOutlined from '@mui/icons-material/GroupsOutlined';

const notifications = [
  {
    id: 1,
    title: 'approvalRequest',
    resource: 'Sala konferencyjna B',
    amount: -10,
    unit: 'minute',
    color: 'warning',
    icon: NotificationsOutlined,
  },
  {
    id: 2,
    title: 'approved',
    resource: 'Samochód służbowy',
    amount: -1,
    unit: 'hour',
    color: 'success',
    icon: FactCheckOutlined,
  },
  {
    id: 3,
    title: 'upcoming',
    resource: 'Sala konferencyjna A',
    amount: -2,
    unit: 'hour',
    color: 'info',
    icon: AccessTimeOutlined,
  },
  {
    id: 4,
    title: 'waitlisted',
    resource: 'Stanowisko 12',
    amount: -3,
    unit: 'hour',
    color: 'secondary',
    icon: GroupsOutlined,
  },
];

export default function DashboardNotifications() {
  const { t, i18n } = useTranslation();

  const timeFormatter = new Intl.RelativeTimeFormat(
    i18n.resolvedLanguage,
    { numeric: 'auto', style: 'short' }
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

          <Stack spacing={1.5} divider={<Divider flexItem />}>
            {notifications.map(({ icon: Icon, ...notification }) => (
              <Stack
                key={notification.id}
                direction="row"
                spacing={1.5}
                alignItems="center"
              >
                <Box sx={{ color: `${notification.color}.main` }}>
                  <Icon />
                </Box>

                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="body2" fontWeight={600}>
                    {t(`dashboard.notificationMessages.${notification.title}`)}
                  </Typography>

                  <Typography variant="caption" color="text.secondary">
                    {notification.resource}
                  </Typography>
                </Box>

                <Typography variant="caption" color="text.secondary">
                  {timeFormatter.format(
                    notification.amount,
                    notification.unit
                  )}
                </Typography>
              </Stack>
            ))}
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}