import { useEffect, useState } from 'react';
import {
  LANGUAGE_STORAGE_KEY,
  loadInitialLanguage,
  loadInitialTheme,
  THEME_STORAGE_KEY,
} from '../i18n';
import type { AppLanguage, AppTheme } from '../types';

export function usePreferences() {
  const [language, setLanguage] = useState<AppLanguage>(() => loadInitialLanguage());
  const [theme, setTheme] = useState<AppTheme>(() => loadInitialTheme());

  useEffect(() => {
    document.documentElement.lang = language;
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    } catch {
      // Ignore storage restrictions
    }
  }, [language]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage restrictions
    }
  }, [theme]);

  return { language, setLanguage, theme, setTheme };
}
