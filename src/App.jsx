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
} from '@mui/material';

import AppLayout from './layout/AppLayout';
import { userNavigation } from './layout/navigation';

import DashboardPage from './pages/DashboardPage';
import LoginPage from './pages/LoginPage';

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
    auth.isLoading ||
    auth.activeNavigator === 'signinRedirect' ||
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
        <Stack spacing={2} alignItems="center">
          <CircularProgress />
          <Typography>{t('auth.loading')}</Typography>
        </Stack>
      </Box>
    );
  }

  if (!auth.isAuthenticated) {
    return <LoginPage />;
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout isAdmin={false} />}>
          {userNavigation.map(({ path, label }) => (
            <Route
              key={path}
              path={path}
              element={
                path === '/'
                  ? <DashboardPage />
                  : <PagePlaceholder title={label} />
              }
            />
          ))}

          <Route
            path="/notifications"
            element={<PagePlaceholder title="navigation.notifications" />}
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