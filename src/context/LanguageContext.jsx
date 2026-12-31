import { createContext, useContext, useState } from 'react';
import { translations } from '../shared/i18n';

const LanguageContext = createContext(null);
const STORAGE_KEY = 'physioai_language';

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === 'ta' ? 'ta' : 'en';
  });

  const setLanguage = (next) => {
    const normalized = next === 'ta' ? 'ta' : 'en';
    setLanguageState(normalized);
    localStorage.setItem(STORAGE_KEY, normalized);
  };

  const t = (key, fallback) => translations[language]?.[key] || translations.en[key] || fallback || key;

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
}
