import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import {
  Box,
  Card,
  CardContent,
  Typography,
  ButtonBase,
} from '@mui/material';

import AddOutlined from '@mui/icons-material/AddOutlined';
import SearchOutlined from '@mui/icons-material/SearchOutlined';
import CalendarMonthOutlined from '@mui/icons-material/CalendarMonthOutlined';
import EventNoteOutlined from '@mui/icons-material/EventNoteOutlined';

const actions = [
  {
    label: 'dashboard.newReservation',
    path: '/resources',
   icon: AddOutlined,
  },
  {
    label: 'navigation.resources',
    path: '/resources',
    icon: SearchOutlined,
  },
  {
    label: 'dashboard.calendarPreview',
    path: '/calendar',
    icon: CalendarMonthOutlined,
  },
  {
    label: 'navigation.reservations',
    path: '/reservations',
    icon: EventNoteOutlined,
  },
];

export default function QuickActions() {
  const { t } = useTranslation();

  return (
    <Card variant="outlined">
      <CardContent>
        <Typography variant="h6" component="h2" fontWeight={700} sx={{ mb: 2 }}>
          {t('dashboard.quickActions')}
        </Typography>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns:
              'repeat(auto-fit, minmax(min(100%, 105px), 1fr))',
            gap: 1.5,
          }}
        >
          {actions.map(({ label, path, icon: Icon }) => (
            <ButtonBase
              key={label}
              component={Link}
              to={path}
              sx={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                gap: 1.5,
                minHeight: 100,
                p: 2,
                borderRadius: 1,
                bgcolor: 'action.hover',

                '&:hover': {
                  bgcolor: 'action.selected',
                },

                '&.Mui-focusVisible': {
                  outline: '2px solid',
                  outlineColor: 'primary.main',
                },
              }}
            >
              <Icon color="primary" fontSize="large" />

              <Typography variant="body2" fontWeight={600} textAlign="center">
                {t(label)}
              </Typography>
            </ButtonBase>
          ))}
        </Box>
      </CardContent>
    </Card>
  );
}