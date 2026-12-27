import { useAuth } from 'react-oidc-context';
import { useTranslation } from 'react-i18next';

import {
  Box,
  Container,
  Card,
  CardContent,
  Stack,
  Typography,
  Button,
  Alert,
} from '@mui/material';

import EventAvailableRounded from '@mui/icons-material/EventAvailableRounded';
import LoginOutlined from '@mui/icons-material/LoginOutlined';

import LanguageSwitcher from '../components/LanguageSwitcher';

export default function LoginPage() {
  const auth = useAuth();
  const { t, i18n } = useTranslation();

  return (
    <Box
      sx={{
        minHeight: '100dvh',
        display: 'flex',
        alignItems: 'center',
        bgcolor: 'background.default',
        p: 2,
      }}
    >
      <Box sx={{ position: 'absolute', top: 16, right: 16 }}>
        <LanguageSwitcher />
      </Box>

      <Container maxWidth="xs">
        <Card variant="outlined">
          <CardContent sx={{ p: 4 }}>
            <Stack spacing={3} alignItems="center">
              <Box
                sx={{
                  display: 'grid',
                  placeItems: 'center',
                  width: 64,
                  height: 64,
                  bgcolor: 'primary.main',
                  color: 'primary.contrastText',
                  borderRadius: 2,
                }}
              >
                <EventAvailableRounded fontSize="large" />
              </Box>

              <Typography variant="h5" fontWeight={700}>
                {t('app.name')}
              </Typography>

              <Typography variant="h6" component="h1">
                {t('auth.title')}
              </Typography>

              <Typography color="text.secondary" textAlign="center">
                {t('auth.description')}
              </Typography>

              {auth.error && (
                <Alert severity="error">
                  {t('auth.signInError')}
                </Alert>
              )}

              <Button
                fullWidth
                size="large"
                variant="contained"
                startIcon={<LoginOutlined />}
                disabled={auth.isLoading || Boolean(auth.activeNavigator)}
                onClick={() =>
                  auth.signinRedirect({
                    extraQueryParams: {
                      ui_locales: i18n.resolvedLanguage,
                    },
                  })
                }
              >
                {t('auth.signIn')}
              </Button>
            </Stack>
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
}