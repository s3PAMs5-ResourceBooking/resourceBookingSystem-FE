import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import {
  Box,
  Card,
  CardContent,
  CardActionArea,
  Typography,
  CircularProgress,
  Alert,
  Button,
} from '@mui/material';

import CategoryOutlined from '@mui/icons-material/CategoryOutlined';

import { useResourceTypes } from '../hooks/useResourceTypes';

export default function PopularResources() {
  const { t } = useTranslation();

  const {
    resourceTypes,
    isLoading,
    error,
    reload,
  } = useResourceTypes();

  return (
    <Card variant="outlined">
      <CardContent>
        <Typography
          variant="h6"
          component="h2"
          fontWeight={700}
          sx={{ mb: 2 }}
        >
          {t('dashboard.resourceCategoriesTitle')}
        </Typography>

        {isLoading ? (
          <Box sx={{ display: 'grid', placeItems: 'center', py: 2 }}>
            <CircularProgress size={24} />
          </Box>
        ) : error ? (
          <Alert
            severity="warning"
            action={
              <Button color="inherit" size="small" onClick={reload}>
                {t('dashboard.retry')}
              </Button>
            }
          >
            {t('dashboard.resourceTypesLoadError')}
          </Alert>
        ) : resourceTypes.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            {t('dashboard.noResourceTypes')}
          </Typography>
        ) : (
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns:
                'repeat(auto-fit, minmax(min(100%, 115px), 1fr))',
              gap: 1.5,
            }}
          >
            {resourceTypes.map((type) => (
              <Card key={type.id} variant="outlined">
                <CardActionArea
                  component={Link}
                  to={`/resources?${new URLSearchParams({
                    typeId: type.id,
                  })}`}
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
                    <CategoryOutlined color="primary" fontSize="large" />
                  </Box>

                  <Box sx={{ p: 1.5 }}>
                    <Typography variant="body2" fontWeight={600}>
                      {type.name}
                    </Typography>
                  </Box>
                </CardActionArea>
              </Card>
            ))}
          </Box>
        )}
      </CardContent>
    </Card>
  );
}