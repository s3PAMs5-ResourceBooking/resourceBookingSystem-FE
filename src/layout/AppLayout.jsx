import { useState } from 'react';
import { Outlet } from 'react-router-dom';

import {
  Box,
  Drawer,
  useMediaQuery,
} from '@mui/material';

import { useTheme } from '@mui/material/styles';

import Sidebar from './Sidebar';
import Header from './Header';

const SIDEBAR_WIDTH = 240;

export default function AppLayout({ isAdmin = false }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));

  return (
    <Box
      sx={{
        display: 'flex',
        minHeight: '100vh',
        bgcolor: 'background.default',
      }}
    >
      {/* Menu desktopowe */}
      <Box
        component="aside"
        sx={{
          display: { xs: 'none', md: 'block' },
          width: SIDEBAR_WIDTH,
          flexShrink: 0,
          height: '100dvh',
          position: 'sticky',
          top: 0,
          overflowY: 'auto',
          borderRight: '1px solid',
          borderColor: 'divider',
          bgcolor: 'background.paper',
        }}
      >
        <Sidebar isAdmin={isAdmin} />
      </Box>

      {/* Menu mobilne */}
      <Drawer
        open={mobileOpen && !isDesktop}
        onClose={() => setMobileOpen(false)}
        slotProps={{
          paper: {
            sx: { width: SIDEBAR_WIDTH },
          },
        }}
      >
        <Sidebar
          isAdmin={isAdmin}
          onNavigate={() => setMobileOpen(false)}
        />
      </Drawer>

      {/* Główna część aplikacji */}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Header onMenuClick={() => setMobileOpen(true)} />

        <Box
          component="main"
          sx={{ p: { xs: 2, sm: 3, lg: 4 } }}
        >
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}