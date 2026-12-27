import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import {
  Button,
  Menu,
  MenuItem,
  Tooltip,
} from '@mui/material';

const languages = [
  { code: 'pl', label: 'Polski' },
  { code: 'en', label: 'English' },
];

export default function LanguageSwitcher() {
  const { t, i18n } = useTranslation();
  const [anchorEl, setAnchorEl] = useState(null);

  const activeLanguage = i18n.resolvedLanguage ?? 'pl';

  return (
    <>
      <Tooltip title={t('header.changeLanguage')}>
        <Button
          color="inherit"
          size="small"
          onClick={(event) => setAnchorEl(event.currentTarget)}
          aria-label={t('header.changeLanguage')}
          aria-haspopup="menu"
          aria-expanded={Boolean(anchorEl)}
          sx={{ minWidth: 40 }}
        >
          {activeLanguage.toUpperCase()}
        </Button>
      </Tooltip>

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={() => setAnchorEl(null)}
      >
        {languages.map(({ code, label }) => (
          <MenuItem
            key={code}
            lang={code}
            selected={activeLanguage === code}
            onClick={() => {
              i18n.changeLanguage(code);
              setAnchorEl(null);
            }}
          >
            {label}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}