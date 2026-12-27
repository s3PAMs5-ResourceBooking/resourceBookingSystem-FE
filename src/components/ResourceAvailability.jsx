import { useTranslation } from 'react-i18next';
import { useTheme } from '@mui/material/styles';

import {
  Box,
  Card,
  CardContent,
  Typography,
  Stack,
} from '@mui/material';

const availability = [
  { label: 'available', count: 12, color: 'success' },
  { label: 'reserved', count: 4, color: 'primary' },
  { label: 'pending', count: 2, color: 'warning' },
];

export default function ResourceAvailability() {
  const { t } = useTranslation();
  const theme = useTheme();

  const total = availability.reduce(
    (sum, item) => sum + item.count,
    0
  );

  const percentage = total
    ? Math.round((availability[0].count / total) * 100)
    : 0;

  let position = 0;

  const segments = availability.map((item) => {
    const start = position;
    position += total ? (item.count / total) * 100 : 0;

    return `${theme.palette[item.color].main} ${start}% ${position}%`;
  });

  return (
    <Card variant="outlined">
      <CardContent>
        <Typography variant="h6" component="h2" fontWeight={700} sx={{ mb: 3 }}>
          {t('dashboard.availability.title')}
        </Typography>

        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 3,
          }}
        >
          <Box
            role="img"
            aria-label={`${t('dashboard.availability.available')}: ${percentage}%`}
            sx={{
              width: 140,
              height: 140,
              borderRadius: '50%',
              background: total
                ? `conic-gradient(${segments.join(', ')})`
                : theme.palette.divider,
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
            }}
          >
            <Box
              sx={{
                width: 108,
                height: 108,
                borderRadius: '50%',
                bgcolor: 'background.paper',
                display: 'grid',
                placeContent: 'center',
                textAlign: 'center',
              }}
            >
              <Typography variant="h4" fontWeight={700}>
                {percentage}%
              </Typography>
            </Box>
          </Box>

          <Stack spacing={1.5} sx={{ flex: '1 1 140px' }}>
            {availability.map((item) => (
              <Stack
                key={item.label}
                direction="row"
                spacing={1}
                alignItems="center"
              >
                <Box
                  sx={{
                    width: 10,
                    height: 10,
                    borderRadius: '50%',
                    bgcolor: `${item.color}.main`,
                  }}
                />

                <Typography variant="body2" sx={{ flex: 1 }}>
                  {t(`dashboard.availability.${item.label}`)}
                </Typography>

                <Typography fontWeight={600}>
                  {item.count}
                </Typography>
              </Stack>
            ))}
          </Stack>
        </Box>
      </CardContent>
    </Card>
  );
}