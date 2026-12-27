import { Link } from 'react-router-dom';
import { alpha } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';
import { useAuth } from 'react-oidc-context';
import UpcomingReservations from '../components/UpcomingReservations';
import DashboardCalendar from '../components/DashboardCalendar';
import QuickActions from '../components/QuickActions';
import DashboardNotifications from '../components/DashboardNotifications';
import PopularResources from '../components/PopularResources';
import ResourceAvailability from '../components/ResourceAvailability';
import {
  Box,
  Button,
  Card,
  CardContent,
  Stack,
  Typography,
} from '@mui/material';

import CalendarMonthOutlined from '@mui/icons-material/CalendarMonthOutlined';
import AccessTimeOutlined from '@mui/icons-material/AccessTimeOutlined';
import GroupsOutlined from '@mui/icons-material/GroupsOutlined';
import Inventory2Outlined from '@mui/icons-material/Inventory2Outlined';
import AddOutlined from '@mui/icons-material/AddOutlined';

const statistics = [
  {
    label: 'dashboard.upcomingReservations',
    value: 3,
    color: 'primary',
    icon: CalendarMonthOutlined,
  },
  {
    label: 'dashboard.pendingApproval',
    value: 1,
    color: 'warning',
    icon: AccessTimeOutlined,
  },
  {
    label: 'dashboard.waitingList',
    value: 2,
    color: 'secondary',
    icon: GroupsOutlined,
  },
  {
    label: 'dashboard.availableResources',
    value: 12,
    color: 'success',
    icon: Inventory2Outlined,
  },
];

function StatisticsCard({ label, value, color, icon: Icon }) {
  return (
    <Card variant="outlined">
      <CardContent>
        <Stack spacing={2}>
          <Box
            sx={(theme) => ({
              width: 42,
              height: 42,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 1,
              color: `${color}.main`,
              bgcolor: alpha(theme.palette[color].main, 0.12),
            })}
          >
            <Icon />
          </Box>

          <Typography variant="body2" color="text.secondary">
            {label}
          </Typography>

          <Typography variant="h4" fontWeight={700}>
            {value}
          </Typography>
          
        </Stack>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
    const { t } = useTranslation();
    const { user } = useAuth();
const firstName = user?.profile?.given_name?.trim();
  return (
    <Stack spacing={3}>
      <Stack
        direction={{ xs: 'column', lg: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'stretch', lg: 'center' }}
        spacing={2}
      >
        <Box>
        <Typography variant="h4" component="h1" fontWeight={700}>
  {firstName
    ? t('dashboard.greetingWithName', { name: firstName })
    : t('dashboard.greeting')}
</Typography>

          <Typography color="text.secondary">
            {t('dashboard.description')}                    
          </Typography>
        </Box>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
          <Button
            component={Link}
            to="/calendar"
            variant="outlined"
            startIcon={<CalendarMonthOutlined />}
          >
            {t('dashboard.calendarPreview')}
          </Button>

          <Button
            component={Link}
            to="/resources"
            variant="contained"
            startIcon={<AddOutlined />}
          >
            {t('dashboard.newReservation')}
          </Button>
        </Stack>
      </Stack>

      <Typography variant="caption" color="text.secondary">
       {t('common.demoData')}
      </Typography>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            sm: 'repeat(2, minmax(0, 1fr))',
            lg: 'repeat(4, minmax(0, 1fr))',
          },
          gap: 2,
        }}
      >
        {statistics.map((statistic) => (
  <StatisticsCard
    key={statistic.label}
    {...statistic}
    label={t(statistic.label)}
  />
))}
      </Box>
     <Box
  sx={{
    display: 'grid',
    gridTemplateColumns: {
      xs: '1fr',
      lg: 'minmax(0, 1fr) minmax(0, 1fr)',
    },
    gap: 2,
    alignItems: 'start',
  }}
>
  <UpcomingReservations />
  <DashboardCalendar />
</Box>
<Box
  sx={{
    display: 'grid',
    gridTemplateColumns: {
      xs: '1fr',
      lg: 'minmax(0, 1fr) minmax(0, 1fr)',
    },
    gap: 2,
  }}
>
  <QuickActions />
  <DashboardNotifications />
</Box>
<Box
  sx={{
    display: 'grid',
    gridTemplateColumns: {
      xs: '1fr',
      lg: 'minmax(0, 1.65fr) minmax(0, 1fr)',
    },
    gap: 2,
  }}
>
  <PopularResources />
  <ResourceAvailability />
</Box>
    </Stack>
  );
}