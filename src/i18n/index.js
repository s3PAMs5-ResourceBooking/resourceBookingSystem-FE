import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import pl from './locales/pl.json';
import en from './locales/en.json';

const savedLanguage = localStorage.getItem('language');

const initialLanguage = ['pl', 'en'].includes(savedLanguage)
  ? savedLanguage
  : 'pl';

i18n.use(initReactI18next).init({
  resources: {
    pl: { translation: pl },
    en: { translation: en },
  },

  lng: initialLanguage,
  fallbackLng: 'pl',
  supportedLngs: ['pl', 'en'],

  interpolation: {
    escapeValue: false,
  },
});

document.documentElement.lang = initialLanguage;

i18n.on('languageChanged', (language) => {
  localStorage.setItem('language', language);
  document.documentElement.lang = language;
});

export default i18n;