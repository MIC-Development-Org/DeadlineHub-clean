import { createContext, useContext, useEffect, useState } from 'react';
import { DARK_THEMES, THEMES } from './themes';

const STORAGE_KEY = 'deadlinehub-theme';
const REMOVED_THEME_ID = 'warm-paper';
const THEME_IDS = new Set(THEMES.map(({ id }) => id));

function isTheme(value) {
  return THEME_IDS.has(value);
}

const ThemeContext = createContext(null);

function getInitialTheme() {
  if (typeof window === 'undefined') return 'light';

  let saved;
  try {
    saved = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    // Ignore storage access errors and fall back to system preference.
  }

  if (saved === REMOVED_THEME_ID) {
    try {
      window.localStorage.setItem(STORAGE_KEY, 'light');
    } catch {
      // The removed theme still falls back to light for this session.
    }
    return 'light';
  }

  if (isTheme(saved)) return saved;

  return window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

function applyThemeToDocument(theme) {
  const root = document.documentElement;
  const isDark = DARK_THEMES.has(theme);
  root.dataset.theme = theme;
  root.classList.toggle('dark', isDark);
  root.style.colorScheme = isDark ? 'dark' : 'light';
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(getInitialTheme);

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  useEffect(() => {
    const mediaQuery = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mediaQuery) return;

    const handleSystemChange = (event) => {
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (isTheme(saved)) return;
      } catch {
        // Ignore storage read errors.
      }
      setThemeState(event.matches ? 'dark' : 'light');
    };

    mediaQuery.addEventListener('change', handleSystemChange);
    return () => mediaQuery.removeEventListener('change', handleSystemChange);
  }, []);

  const setTheme = (nextTheme) => {
    if (!isTheme(nextTheme)) {
      throw new Error(`Unknown theme: ${nextTheme}`);
    }

    applyThemeToDocument(nextTheme);
    setThemeState(nextTheme);
    try {
      window.localStorage.setItem(STORAGE_KEY, nextTheme);
    } catch {
      // Ignore storage write errors.
    }
  };

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}
