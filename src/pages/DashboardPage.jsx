import { useState } from 'react';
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

import { useMyReservations } from '../hooks/useMyReservations';
import { useResources } from '../hooks/useResources';
import { useWaitingCount } from '../hooks/useWaitingCount';

import {
  Box,
  Button,
  Card,
  CardContent,
  Stack,
  Typography,
  Alert,
} from '@mui/material';

import CalendarMonthOutlined from '@mui/icons-material/CalendarMonthOutlined';
import AccessTimeOutlined from '@mui/icons-material/AccessTimeOutlined';
import GroupsOutlined from '@mui/icons-material/GroupsOutlined';
import Inventory2Outlined from '@mui/icons-material/Inventory2Outlined';
import AddOutlined from '@mui/icons-material/AddOutlined';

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
  const [now] = useState(() => Date.now());

  const {
    reservations,
    isLoading: reservationsLoading,
    error: reservationsError,
    reload: reloadReservations,
  } = useMyReservations();

  const {
    totalElements,
    isLoading: resourcesLoading,
    error: resourcesError,
    reload: reloadResources,
  } = useResources({ size: 1 });
const {
  waitingCount,
  isLoading: waitingLoading,
  error: waitingError,
  reload: reloadWaiting,
} = useWaitingCount();

  const upcomingReservations = reservations
  .filter(
    (reservation) =>
      ['APPROVED', 'PENDING'].includes(reservation.status) &&
      Date.parse(reservation.startAt) >= now
  )
  .sort(
    (a, b) => Date.parse(a.startAt) - Date.parse(b.startAt)
  );

const upcomingCount = upcomingReservations.length;

  const pendingCount = reservations.filter(
    (reservation) => reservation.status === 'PENDING'
  ).length;

  const statistics = [
    {
      label: 'dashboard.upcomingReservations',
      value: reservationsLoading
        ? '…'
        : reservationsError
          ? '—'
          : upcomingCount,
      color: 'primary',
      icon: CalendarMonthOutlined,
    },
    {
      label: 'dashboard.pendingApproval',
      value: reservationsLoading
        ? '…'
        : reservationsError
          ? '—'
          : pendingCount,
      color: 'warning',
      icon: AccessTimeOutlined,
    },
    {
      label: 'dashboard.waitingList',
      value: waitingLoading
        ? '…'
        : waitingError
          ? '—'
          : waitingCount,
      color: 'secondary',
      icon: GroupsOutlined,
    },
    {
      label: 'dashboard.catalogResources',
      value: resourcesLoading
        ? '…'
        : resourcesError
          ? '—'
          : totalElements,
      color: 'success',
      icon: Inventory2Outlined,
    },
  ];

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

      {(reservationsError || resourcesError || waitingError) && (
        <Alert
          severity="warning"
          action={
            <Button
              color="inherit"
              size="small"
              onClick={() => {
                if (reservationsError) reloadReservations();
                if (resourcesError) reloadResources();
                if (waitingError) reloadWaiting();
              }}
            >
              {t('dashboard.retry')}
            </Button>
          }
        >
          {t('dashboard.statsLoadError')}
        </Alert>
      )}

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

      <Typography variant="caption" color="text.secondary">
        {t('common.demoData')}
      </Typography>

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
        <UpcomingReservations
  reservations={upcomingReservations.slice(0, 3)}
  isLoading={reservationsLoading}
  error={reservationsError}
/>
        <DashboardCalendar
  reservations={reservations}
  isLoading={reservationsLoading}
  error={reservationsError}
/>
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
        <Typography variant="caption" color="text.secondary">
  {t('common.demoData')}
</Typography>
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