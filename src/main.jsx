import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AuthProvider } from 'react-oidc-context';

import './index.css';
import './i18n';

import App from './App.jsx';
import AppThemeProvider from './theme/AppThemeProvider.jsx';
import { oidcConfig } from './auth/oidcConfig';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AppThemeProvider>
      <AuthProvider {...oidcConfig}>
        <App />
      </AuthProvider>
    </AppThemeProvider>
  </StrictMode>
);