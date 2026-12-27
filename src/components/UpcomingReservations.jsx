import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import {
  Box,
  Card,
  CardContent,
  Typography,
  Stack,
  Chip,
  Button,
  Divider,
} from '@mui/material';

import MeetingRoomOutlined from '@mui/icons-material/MeetingRoomOutlined';
import DirectionsCarOutlined from '@mui/icons-material/DirectionsCarOutlined';
import ComputerOutlined from '@mui/icons-material/ComputerOutlined';

import { mockReservations } from '../data/mockReservations';

const resourceIcons = {
  room: MeetingRoomOutlined,
  vehicle: DirectionsCarOutlined,
  workstation: ComputerOutlined,
};

const statusColors = {
  approved: 'success',
  pending: 'warning',
  waitlisted: 'info',
};

export default function UpcomingReservations() {
  const { t, i18n } = useTranslation();

  const locale = i18n.resolvedLanguage === 'en'
    ? 'en-GB'
    : 'pl-PL';

  const dateFormatter = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
  });

  return (
    <Card variant="outlined">
      <CardContent>
        <Stack spacing={2}>
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 1,
            }}
          >
            <Typography variant="h6" component="h2" fontWeight={700}>
              {t('dashboard.upcomingReservations')}
            </Typography>

            <Button component={Link} to="/reservations" size="small">
              {t('common.seeAll')}
            </Button>
          </Box>

          <Stack spacing={2} divider={<Divider flexItem />}>
            {mockReservations.map((reservation) => {
              const Icon = resourceIcons[reservation.type];

              return (
                <Stack
                  key={reservation.id}
                  direction="row"
                  spacing={1.5}
                  alignItems="center"
                >
                  <Box
                    sx={{
                      width: 52,
                      height: 52,
                      flexShrink: 0,
                      bgcolor: 'action.hover',
                      color: 'primary.main',
                      borderRadius: 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Icon />
                  </Box>

                  <Box
                    sx={{
                      flex: 1,
                      minWidth: 0,
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: 1,
                    }}
                  >
                    <Box sx={{ flex: '1 1 150px' }}>
                      <Typography fontWeight={600}>
                        {reservation.name}
                      </Typography>

                      <Typography variant="body2" color="text.secondary">
                        {dateFormatter.format(
                          new Date(`${reservation.date}T12:00:00`)
                        )}
                        {', '}
                        {reservation.startTime}–{reservation.endTime}
                      </Typography>

                      <Typography variant="caption" color="text.secondary">
                        {reservation.location}
                      </Typography>
                    </Box>

                    <Chip
                      label={t(`status.${reservation.status}`)}
                      color={statusColors[reservation.status]}
                      variant="outlined"
                      size="small"
                    />
                  </Box>
                </Stack>
              );
            })}
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}