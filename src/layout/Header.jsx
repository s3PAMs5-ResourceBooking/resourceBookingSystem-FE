import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from 'react-oidc-context';

import {
  Box,
  Avatar,
  IconButton,
  OutlinedInput,
  InputAdornment,
  Menu,
  MenuItem,
  ListItemIcon,
  Tooltip,
  Badge,
} from '@mui/material';

import MenuOutlined from '@mui/icons-material/MenuOutlined';
import SearchOutlined from '@mui/icons-material/SearchOutlined';
import NotificationsOutlined from '@mui/icons-material/NotificationsOutlined';
import LightModeOutlined from '@mui/icons-material/LightModeOutlined';
import DarkModeOutlined from '@mui/icons-material/DarkModeOutlined';
import ContrastOutlined from '@mui/icons-material/ContrastOutlined';
import PersonOutlined from '@mui/icons-material/PersonOutlined';
import LogoutOutlined from '@mui/icons-material/LogoutOutlined';

import { useThemeMode } from '../theme/ThemeModeContext';
import { useUnreadCount } from '../hooks/useUnreadCount';
import LanguageSwitcher from '../components/LanguageSwitcher';

const themeOptions = [
  { value: 'light', icon: LightModeOutlined },
  { value: 'dark', icon: DarkModeOutlined },
  { value: 'highContrast', icon: ContrastOutlined },
];

export default function Header({ onMenuClick }) {
  const { t } = useTranslation();
  const { mode, setMode } = useThemeMode();
  const auth = useAuth();
const initials = [
  auth.user?.profile?.given_name,
  auth.user?.profile?.family_name,
]
  .map((name) => name?.trim().charAt(0) ?? '')
  .join('')
  .toUpperCase();
  const [anchorEl, setAnchorEl] = useState(null);
  const [profileAnchorEl, setProfileAnchorEl] = useState(null);
  const [search, setSearch] = useState('');
  const unreadCount = useUnreadCount();

  const navigate = useNavigate();

  const ActiveThemeIcon =
    themeOptions.find((option) => option.value === mode)?.icon
    ?? LightModeOutlined;

  const handleSearch = (event) => {
    event.preventDefault();

    const query = search.trim();

    navigate(
      query
        ? `/resources?${new URLSearchParams({ q: query })}`
        : '/resources'
    );
  };

  const handleLogout = () => {
    setProfileAnchorEl(null);
    void auth.signoutRedirect();
  };

  return (
    <Box
      component="header"
      sx={{
        display: 'flex',
        flexWrap: { xs: 'wrap', sm: 'nowrap' },
        alignItems: 'center',
        gap: { xs: 1, md: 2 },
        px: { xs: 1, md: 3 },
        py: 1.5,
        bgcolor: 'background.paper',
        borderBottom: '1px solid',
        borderColor: 'divider',
        position: 'sticky',
        top: 0,
        zIndex: (theme) => theme.zIndex.appBar,
      }}
    >
      <IconButton
        onClick={onMenuClick}
        aria-label={t('header.openMenu')}
        sx={{ display: { xs: 'inline-flex', md: 'none' } }}
      >
        <MenuOutlined />
      </IconButton>

      <Box
        component="form"
        onSubmit={handleSearch}
        sx={{
          order: { xs: 1, sm: 0 },
          flex: { xs: '0 0 100%', sm: '1 1 200px' },
          maxWidth: { xs: 'none', sm: 480 },
          minWidth: 0,
        }}
      >
        <OutlinedInput
          fullWidth
          size="small"
          placeholder={t('header.searchPlaceholder')}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          slotProps={{
            input: {
              'aria-label': t('navigation.resources'),
            },
          }}
          startAdornment={
            <InputAdornment position="start">
              <IconButton
                type="submit"
                aria-label={t('header.search')}
                edge="start"
              >
                <SearchOutlined fontSize="small" />
              </IconButton>
            </InputAdornment>
          }
        />
      </Box>

      <Box sx={{ flexGrow: 1 }} />

      <Tooltip title={t('navigation.notifications')}>
  <IconButton
    component={Link}
    to="/notifications"
    aria-label={
      unreadCount > 0
        ? `${t('navigation.notifications')} (${unreadCount})`
        : t('navigation.notifications')
    }
  >
    <Badge
      badgeContent={unreadCount ?? 0}
      color="error"
      max={99}
    >
      <NotificationsOutlined />
    </Badge>
  </IconButton>
</Tooltip>

      <Tooltip title={t('header.changeTheme')}>
        <IconButton
          onClick={(event) => setAnchorEl(event.currentTarget)}
          aria-label={t('header.changeTheme')}
          aria-haspopup="menu"
          aria-expanded={Boolean(anchorEl)}
        >
          <ActiveThemeIcon />
        </IconButton>
      </Tooltip>

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={() => setAnchorEl(null)}
      >
        {themeOptions.map(({ value, icon: Icon }) => (
          <MenuItem
            key={value}
            selected={mode === value}
            onClick={() => {
              setMode(value);
              setAnchorEl(null);
            }}
          >
            <ListItemIcon>
              <Icon fontSize="small" />
            </ListItemIcon>

            {t(`theme.${value}`)}
          </MenuItem>
        ))}
      </Menu>

      <LanguageSwitcher />

      <Tooltip title={t('header.accountMenu')}>
        <IconButton
          id="profile-menu-button"
          onClick={(event) => setProfileAnchorEl(event.currentTarget)}
          aria-label={t('header.accountMenu')}
          aria-haspopup="menu"
          aria-expanded={Boolean(profileAnchorEl)}
          aria-controls={
            profileAnchorEl ? 'profile-menu' : undefined
          }
          sx={{ p: 0.5 }}
        >
          <Avatar
            sx={{
              bgcolor: 'primary.main',
              color: 'primary.contrastText',
              width: 36,
              height: 36,
            }}
          >
            {initials || <PersonOutlined />}
          </Avatar>
        </IconButton>
      </Tooltip>

      <Menu
        id="profile-menu"
        anchorEl={profileAnchorEl}
        open={Boolean(profileAnchorEl)}
        onClose={() => setProfileAnchorEl(null)}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'right',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
        slotProps={{
          list: {
            'aria-labelledby': 'profile-menu-button',
          },
        }}
      >
        <MenuItem onClick={handleLogout}>
          <ListItemIcon>
            <LogoutOutlined fontSize="small" />
          </ListItemIcon>

          {t('header.signOut')}
        </MenuItem>
      </Menu>
    </Box>
  );
}