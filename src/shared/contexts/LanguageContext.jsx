import { createContext, useContext, useState } from 'react';
import hi from '@/shared/i18n/hi.json';
import en from '@/shared/i18n/en.json';
import hiUiText from '@/shared/i18n/uiText.hi.json';

const translations = {
  hi: { ...hi, ...hiUiText },
  en
};
const englishKeys = new Map(
  Object.entries(en).map(([key, value]) => [value, key])
);

export const translateText = (text, variables = {}) => {
  const lang = localStorage.getItem('lang') === 'hi' ? 'hi' : 'en';
  const key = Object.hasOwn(en, text) ? text : englishKeys.get(text);
  const translated = lang === 'en'
    ? en[key] || text
    : translations.hi?.[text] || translations.hi?.[key] || text;

  return Object.entries(variables).reduce(
    (result, [name, value]) => result.replaceAll(`{{${name}}}`, String(value)),
    translated
  );
};

const LanguageContext = createContext();

export const LanguageProvider = ({ children }) => {
  const [lang, setLang] = useState(() => {
    const storedLang = localStorage.getItem('lang');
    const preferenceSet = localStorage.getItem('langPreferenceSet') === '1';

    if (preferenceSet && (storedLang === 'en' || storedLang === 'hi')) {
      return storedLang;
    }

    localStorage.setItem('lang', 'en');
    return 'en';
  });

  const t = (key) => translations[lang]?.[key] || translations['en']?.[key] || key;

  const toggleLanguage = () => {
    const newLang = lang === 'hi' ? 'en' : 'hi';
    setLang(newLang);
    localStorage.setItem('lang', newLang);
    localStorage.setItem('langPreferenceSet', '1');
  };

  const setLanguage = (newLang) => {
    setLang(newLang);
    localStorage.setItem('lang', newLang);
    localStorage.setItem('langPreferenceSet', '1');
  };

  return (
    <LanguageContext.Provider value={{ lang, language: lang, t, toggleLanguage, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used within LanguageProvider');
  return context;
};
