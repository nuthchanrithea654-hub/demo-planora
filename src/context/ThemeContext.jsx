import { createContext, useContext, useEffect, useMemo } from 'react';
import { useStoredMode, useStoredTheme } from '../hooks/useLocalStorage';
const ThemeContext = createContext(null);
const themeColor = { light: '#f8f7f3', dark: '#1b1522' };

// Cross-fade colors only for an explicit switch, so page loads never animate.
function crossFade() {
  const root = document.documentElement;
  if (matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  root.classList.add('theme-transition');
  clearTimeout(crossFade.timer);
  crossFade.timer = setTimeout(() => root.classList.remove('theme-transition'), 400);
}

export function ThemeProvider({ children }) {
  // theme is the light-mode atmosphere (warm or sage); mode is light or dark.
  const [theme, setTheme] = useStoredTheme();
  const [mode, setStoredMode] = useStoredMode();
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  useEffect(() => {
    document.documentElement.dataset.mode = mode;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColor[mode]);
  }, [mode]);
  const value = useMemo(() => {
    const setMode = next => {
      if (next !== mode) crossFade();
      setStoredMode(next);
    };
    return { theme, setTheme, mode, setMode, toggleMode: () => setMode(mode === 'dark' ? 'light' : 'dark') };
  }, [theme, setTheme, mode, setStoredMode]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
export const useTheme = () => useContext(ThemeContext);
