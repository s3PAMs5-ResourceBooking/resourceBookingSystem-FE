import { useState } from 'react';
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

  const [loginError, setLoginError] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);

  const handleSignIn = async () => {
    setLoginError(false);
    setIsSigningIn(true);

    try {
      const authority = auth.settings.authority.replace(/\/+$/, '');

      const response = await fetch(
        `${authority}/.well-known/openid-configuration`,
        {
          cache: 'no-store',
          signal: AbortSignal.timeout(5000),
        }
      );

      if (!response.ok) {
        throw new Error('Identity provider unavailable');
      }

      await auth.signinRedirect({
        extraQueryParams: {
          ui_locales: i18n.resolvedLanguage,
        },
      });
    } catch {
      setLoginError(true);
    } finally {
      setIsSigningIn(false);
    }
  };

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
            <Stack spacing={3} sx={{ alignItems: 'center' }}>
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

              <Typography
                color="text.secondary"
                sx={{ textAlign: 'center' }}
              >
                {t('auth.description')}
              </Typography>

              {!isSigningIn && (loginError || auth.error) && (
                <Alert severity="error" sx={{ width: '100%' }}>
                  {t('auth.signInError')}
                </Alert>
              )}

              <Button
                fullWidth
                size="large"
                variant="contained"
                startIcon={<LoginOutlined />}
                disabled={
                  isSigningIn ||
                  auth.isLoading ||
                  Boolean(auth.activeNavigator)
                }
                onClick={handleSignIn}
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