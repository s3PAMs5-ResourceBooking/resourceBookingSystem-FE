import {
  BrowserRouter,
  Routes,
  Route,
} from 'react-router-dom';

import { useAuth } from 'react-oidc-context';
import { useTranslation } from 'react-i18next';

import {
  Box,
  Typography,
  Stack,
  CircularProgress,
  Alert,
  Button,
} from '@mui/material';

import AppLayout from './layout/AppLayout';
import ApprovalsPage from './admin/ApprovalsPage';
import AdminResourcesPage from './admin/AdminResourcesPage';
import CalendarPage from './pages/CalendarPage';
import NotificationsPage from './pages/NotificationsPage';
import AdminResourceTypesPage from './admin/AdminResourceTypesPage';
import AdminUsersPage from './admin/AdminUsersPage';

import {
  userNavigation,
  adminNavigation,
} from './layout/navigation';

import { useCurrentUser } from './hooks/useCurrentUser';

import DashboardPage from './pages/DashboardPage';
import LoginPage from './pages/LoginPage';
import ResourcesPage from './pages/ResourcesPage';
import MyReservationsPage from './pages/MyReservationsPage';
import ResourceDetailsPage from './pages/ResourceDetailsPage';
import WaitlistPage from './pages/WaitlistPage';
import AdminStatisticsPage from './admin/AdminStatisticsPage';
import AdminLogsPage from './admin/AdminLogsPage';
import AdminPoliciesPage from './admin/AdminPoliciesPage';

function PagePlaceholder({ title }) {
  const { t } = useTranslation();

  return (
    <Box>
      <Typography variant="h4" component="h1" fontWeight={700}>
        {t(title)}
      </Typography>

      <Typography color="text.secondary" sx={{ mt: 1 }}>
        {t('common.underConstruction')}
      </Typography>
    </Box>
  );
}

function App() {
  const auth = useAuth();
  const { t } = useTranslation();

   if (
    (auth.isLoading && auth.activeNavigator !== 'signinRedirect') ||
    auth.activeNavigator === 'signoutRedirect'
  ) {
    return (
      <Box
        sx={{
          minHeight: '100dvh',
          display: 'grid',
          placeItems: 'center',
        }}
      >
        <Stack spacing={2} sx={{ alignItems: 'center' }}>
          <CircularProgress />
          <Typography>{t('auth.loading')}</Typography>
        </Stack>
      </Box>
    );
  }

  if (!auth.isAuthenticated) {
    return <LoginPage />;
  }

  return <AuthenticatedApp key={auth.user?.profile?.sub} />;
}

function AuthenticatedApp() {
  const auth = useAuth();
  const { t } = useTranslation();

  const { profile, isAdmin, isLoading, error } = useCurrentUser();

  if (isLoading) {
    return (
      <Box
        sx={{
          minHeight: '100dvh',
          display: 'grid',
          placeItems: 'center',
        }}
      >
        <Stack spacing={2} sx={{ alignItems: 'center' }}>
          <CircularProgress />
          <Typography>{t('auth.loadingProfile')}</Typography>
        </Stack>
      </Box>
    );
  }

  if (error || !profile) {
    return (
      <Box sx={{ maxWidth: 480, mx: 'auto', p: 3, mt: 5 }}>
        <Stack spacing={2}>
          <Alert severity="error">
            {t('auth.profileLoadError')}
            {error?.status ? ` (${error.status})` : ''}
          </Alert>

          <Button
            variant="outlined"
            onClick={() => window.location.reload()}
          >
            {t('auth.retry')}
          </Button>

          <Button onClick={() => void auth.signoutRedirect()}>
            {t('header.signOut')}
          </Button>
        </Stack>
      </Box>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout isAdmin={isAdmin} />}>
          {userNavigation.map(({ path, label }) => (
            <Route
              key={path}
              path={path}
              element={
  path === '/'
    ? <DashboardPage />
    : path === '/resources'
      ? <ResourcesPage />
     : path === '/reservations'
  ? <MyReservationsPage />
  : path === '/calendar'
  ? <CalendarPage />
  : path === '/waitlist'
    ? <WaitlistPage />
    : <PagePlaceholder title={label} />
}
            />
          ))}

          <Route
            path="/resources/:id"
            element={<ResourceDetailsPage />}
          />

         {isAdmin &&
  adminNavigation.map(({ path, label }) => (
    <Route
      key={path}
      path={path}
      element={
        path === '/admin/approvals'
          ? <ApprovalsPage />
         : path === '/admin/resources'
  ? <AdminResourcesPage />
  : path === '/admin/resource-types'
  ? <AdminResourceTypesPage />
  : path === '/admin/users'
    ? <AdminUsersPage />
    : path === '/admin/statistics'
  ? <AdminStatisticsPage />
: path === '/admin/logs'
  ? <AdminLogsPage />
: path === '/admin/policies'
  ? <AdminPoliciesPage />
    : <PagePlaceholder title={label} />
      }
    />
  ))}

          <Route
  path="/notifications"
  element={<NotificationsPage />}
/>

          <Route
            path="/admin/*"
            element={
              isAdmin ? (
                <PagePlaceholder title="common.notFound" />
              ) : (
                <Alert severity="error">
                  {t('auth.accessDenied')}
                </Alert>
              )
            }
          />

          <Route
            path="*"
            element={<PagePlaceholder title="common.notFound" />}
          />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;