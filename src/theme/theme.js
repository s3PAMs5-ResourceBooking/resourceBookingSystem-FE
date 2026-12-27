import { createTheme } from '@mui/material/styles';

const palettes = {
  light: {
    mode: 'light',
    primary: { main: '#3455F5', contrastText: '#FFFFFF' },
    secondary: { main: '#7C3AED' },
    background: {
      default: '#F5F7FB',
      paper: '#FFFFFF',
    },
    text: {
      primary: '#111827',
      secondary: '#64748B',
    },
    divider: '#E2E8F0',
    success: { main: '#047857' },
    warning: { main: '#B45309' },
    error: { main: '#DC2626' },
    info: { main: '#2563EB' },
  },

  dark: {
    mode: 'dark',
    primary: { main: '#287FFF', contrastText: '#07111F' },
    secondary: { main: '#A78BFA' },
    background: {
      default: '#0B1729',
      paper: '#16263B',
    },
    text: {
      primary: '#F1F5F9',
      secondary: '#A0AEC0',
    },
    divider: '#294560',
    success: { main: '#34D399' },
    warning: { main: '#FBBF24' },
    error: { main: '#F87171' },
    info: { main: '#60A5FA' },
  },

  highContrast: {
    mode: 'dark',
    primary: { main: '#FFFF00', contrastText: '#000000' },
    secondary: { main: '#00FFFF' },
    background: {
      default: '#000000',
      paper: '#121212',
    },
    text: {
      primary: '#FFFFFF',
      secondary: '#FFFFFF',
    },
    divider: '#FFFFFF',
    success: { main: '#00FF88' },
    warning: { main: '#FFFF00' },
    error: { main: '#FF8080' },
    info: { main: '#00FFFF' },
  },
};

export const createAppTheme = (mode = 'light') =>
  createTheme({
    cssVariables: true,
    palette: palettes[mode] ?? palettes.light,

    spacing: 8,

    shape: {
      borderRadius: 12,
    },

    typography: {
      fontFamily: '"Segoe UI", Arial, sans-serif',
      fontSize: 14,
      button: {
        textTransform: 'none',
        fontWeight: 600,
      },
    },

    components: {
      MuiButton: {
        defaultProps: {
          disableElevation: true,
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
          },
        },
      },
    },
  });