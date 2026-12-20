import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const THEME_MODE_KEY = 'themeMode';
const THEME_COLOR_KEY = 'themeColor';
const LEGACY_MODE_KEY = 'theme';

const themeOptions = [
  {
    id: 'classic',
    label: 'Classic',
    description: 'Deep teal palette',
    swatches: ['#5C7C89', '#C8D6DC', '#1F4959', '#242424']
  },
  {
    id: 'ocean',
    label: 'Ocean',
    description: 'Steel blue tones',
    swatches: ['#6B8FAD', '#D0DEE8', '#1B3D5C', '#1A2332']
  },
  {
    id: 'forest',
    label: 'Forest',
    description: 'Teal green palette',
    swatches: ['#5C8B7A', '#CBDDD6', '#1D4A3A', '#1E2E26']
  },
  {
    id: 'slate',
    label: 'Slate',
    description: 'Cool gray theme',
    swatches: ['#7B8FA1', '#D2DAE2', '#2D3E50', '#202830']
  },
  {
    id: 'royal',
    label: 'Royal',
    description: 'Deep purple accent',
    swatches: ['#885fc3', '#D8CEE6', '#461785', '#180d24']
  },
  {
    id: 'mono',
    label: 'Monochrome',
    description: 'Clean black & white',
    swatches: ['#111111', '#E8E8E8', '#FFFFFF', '#333333']
  },
  {
    id: 'conoco',
    label: 'Conoco',
    description: 'Corporate theme',
    swatches: ['#e6e3e3','#000000', '#FFFFFF', '#333333']
  }
];

const ThemeContext = createContext();

const getInitialMode = () => {
  const legacyMode = localStorage.getItem(LEGACY_MODE_KEY);
  if (legacyMode === 'light' || legacyMode === 'dark') return legacyMode;

  const storedMode = localStorage.getItem(THEME_MODE_KEY);
  if (storedMode === 'light' || storedMode === 'dark') return storedMode;

  const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  return prefersDark ? 'dark' : 'light';
};

const getInitialTheme = () => {
  const storedTheme = localStorage.getItem(THEME_COLOR_KEY);
  if (themeOptions.some((theme) => theme.id === storedTheme)) return storedTheme;
  localStorage.removeItem(THEME_COLOR_KEY);
  return 'classic';
};

export const ThemeProvider = ({ children }) => {
  const [mode, setMode] = useState(getInitialMode);
  const [themeId, setThemeId] = useState(getInitialTheme);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', mode === 'dark' && themeId !== 'conoco');
    document.documentElement.setAttribute('data-color-theme', themeId);

    localStorage.setItem(THEME_MODE_KEY, mode);
    localStorage.setItem(LEGACY_MODE_KEY, mode);
    localStorage.setItem(THEME_COLOR_KEY, themeId);
  }, [mode, themeId]);

  const value = useMemo(
    () => ({
      mode: themeId === 'conoco' ? 'light' : mode,
      themeId,
      themes: themeOptions,
      setThemeId,
      setMode,
      toggleMode: () => setMode((prev) => (prev === 'dark' ? 'light' : 'dark'))
    }),
    [mode, themeId]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider');
  return context;
};
