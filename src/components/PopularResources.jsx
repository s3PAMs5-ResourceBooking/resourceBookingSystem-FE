import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import {
  Box,
  Card,
  CardContent,
  CardActionArea,
  Typography,
} from '@mui/material';

import MeetingRoomOutlined from '@mui/icons-material/MeetingRoomOutlined';
import DirectionsCarOutlined from '@mui/icons-material/DirectionsCarOutlined';
import ComputerOutlined from '@mui/icons-material/ComputerOutlined';
import VideocamOutlined from '@mui/icons-material/VideocamOutlined';

const categories = [
  { type: 'rooms', count: 6, icon: MeetingRoomOutlined },
  { type: 'vehicles', count: 4, icon: DirectionsCarOutlined },
  { type: 'workstations', count: 5, icon: ComputerOutlined },
  { type: 'equipment', count: 3, icon: VideocamOutlined },
];

export default function PopularResources() {
  const { t } = useTranslation();

  return (
    <Card variant="outlined">
      <CardContent>
        <Typography variant="h6" component="h2" fontWeight={700} sx={{ mb: 2 }}>
          {t('dashboard.popularResources')}
        </Typography>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns:
              'repeat(auto-fit, minmax(min(100%, 115px), 1fr))',
            gap: 1.5,
          }}
        >
          {categories.map(({ type, count, icon: Icon }) => (
            <Card key={type} variant="outlined">
              <CardActionArea
                component={Link}
                to={`/resources?type=${type}`}
                sx={{ height: '100%' }}
              >
                <Box
                  sx={{
                    height: 80,
                    bgcolor: 'action.hover',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Icon color="primary" fontSize="large" />
                </Box>

                <Box sx={{ p: 1.5 }}>
                  <Typography variant="body2" fontWeight={600}>
                    {t(`dashboard.resourceCategories.${type}`)}
                  </Typography>

                  <Typography variant="caption" color="text.secondary">
                    {t('dashboard.resourceCount', { count })}
                  </Typography>
                </Box>
              </CardActionArea>
            </Card>
          ))}
        </Box>
      </CardContent>
    </Card>
  );
}