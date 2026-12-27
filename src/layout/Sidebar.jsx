import { NavLink } from 'react-router-dom';
import { alpha } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';
import {
  Box,
  Typography,
  List,
  ListItemButton,
  ListItemIcon,
  Divider,
} from '@mui/material';

import EventAvailableRounded from '@mui/icons-material/EventAvailableRounded';

import { userNavigation, adminNavigation } from './navigation';

function NavigationList({ items, onNavigate }) {
  const { t } = useTranslation();
  return (
    <List disablePadding>
      {items.map(({ label, path, icon: Icon }) => (
        <ListItemButton
          key={path}
          component={NavLink}
          to={path}
          end={path === '/'}
          onClick={onNavigate}
          sx={(theme) => ({
            mb: 0.5,
            minHeight: 44,
            borderRadius: 1,
            color: 'text.secondary',

            '&.active': {
              color: 'primary.main',
              fontWeight: 600,
              backgroundColor: alpha(
                theme.palette.primary.main,
                0.12
              ),
            },
          })}
        >
          <ListItemIcon sx={{ minWidth: 36, color: 'inherit' }}>
            <Icon fontSize="small" />
          </ListItemIcon>

          <Typography variant="body2" fontWeight="inherit">
            {t(label) }
          </Typography>
        </ListItemButton>
      ))}
    </List>
  );
}

export default function Sidebar({
  isAdmin = false,
  onNavigate,
}) {
  const { t } = useTranslation();
  return (
    <Box
      component="nav"
      aria-label={t('navigation.menu')}
      sx={{
        height: '100%',
        bgcolor: 'background.paper',
        p: 2,
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          mb: 4,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            bgcolor: 'primary.main',
            color: 'primary.contrastText',
            p: 1,
            borderRadius: 1,
          }}
        >
          <EventAvailableRounded />
        </Box>

        <Typography variant="h6" fontWeight={700}>
          {t('app.name')}
        </Typography>
      </Box>

      <NavigationList
        items={userNavigation}
        onNavigate={onNavigate}
      />

      {isAdmin && (
        <>
          <Divider sx={{ my: 2 }} />

          <NavigationList
            items={adminNavigation}
            onNavigate={onNavigate}
          />
        </>
      )}
    </Box>
  );
}