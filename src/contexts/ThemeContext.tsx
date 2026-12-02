import React, { createContext, useContext, useEffect, useState } from 'react';
import { DEFAULT_PREFERENCES, UserPreferences } from '../types/theme.types';
import { getUserPreferences, saveUserPreferences } from '../services/auth.service';
import { useAuth } from './AuthContext';
import { formatMoney as fmtMoney } from '../lib/formatters';

interface ThemeContextValue {
  preferences: UserPreferences;
  resolvedTheme: 'light' | 'dark';
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  formatCurrency: (amountVnd: number, compact?: boolean) => string;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_PREFERENCES('guest'));
  const [systemDark, setSystemDark] = useState<boolean>(
    typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
  );

  useEffect(() => {
    if (user) {
      setPreferences(getUserPreferences(user.id));
    } else {
      setPreferences(DEFAULT_PREFERENCES('guest'));
    }
  }, [user]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const resolvedTheme: 'light' | 'dark' =
    preferences.themeMode === 'system'
      ? systemDark
        ? 'dark'
        : 'light'
      : preferences.themeMode;

  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.setAttribute('data-accent', preferences.accentColor);
    root.setAttribute('data-radius', preferences.borderRadius);
    root.setAttribute('data-density', preferences.density);
    root.setAttribute('data-font', preferences.fontFamily || 'be-vietnam');
    root.setAttribute('data-font-scale', preferences.fontScale || 'md');
    const hasWp = preferences.wallpaperType !== 'none' && Boolean(preferences.wallpaperValue);
    root.setAttribute('data-has-wallpaper', hasWp ? 'true' : 'false');
    root.style.setProperty('--app-card-opacity', String((preferences.cardOpacity ?? 88) / 100));
  }, [
    resolvedTheme,
    preferences.accentColor,
    preferences.borderRadius,
    preferences.density,
    preferences.fontFamily,
    preferences.fontScale,
    preferences.wallpaperType,
    preferences.wallpaperValue,
    preferences.cardOpacity,
  ]);

  const updatePreferences = (patch: Partial<UserPreferences>) => {
    setPreferences((prev) => {
      const next = { ...prev, ...patch };
      if (user) {
        saveUserPreferences({ ...next, userId: user.id });
      }
      return next;
    });
  };

  const formatCurrency = (amountVnd: number, compact = false) =>
    fmtMoney(amountVnd, preferences.currency, preferences.usdExchangeRate, compact);

  return (
    <ThemeContext.Provider value={{ preferences, resolvedTheme, updatePreferences, formatCurrency }}>
      {children}
    </ThemeContext.Provider>
  );
};

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
