import { createContext, useContext, useLayoutEffect, useMemo, useRef } from 'react';
import { flushSync } from 'react-dom';
import { useStoredMode, useStoredTheme } from '../hooks/useLocalStorage';
const ThemeContext = createContext(null);
const themeColor = { light: '#f8f7f3', dark: '#1b1522' };

export function ThemeProvider({ children }) {
  // theme is the light-mode atmosphere (warm or sage); mode is light or dark.
  const [theme, setTheme] = useStoredTheme();
  const [mode, setStoredMode] = useStoredMode();
  const active = useRef(null);
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  useLayoutEffect(() => {
    document.documentElement.dataset.mode = mode;
    document.documentElement.style.colorScheme = mode;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColor[mode]);
  }, [mode]);
  const value = useMemo(() => {
    const setMode = next => {
      if (next === mode || !['light', 'dark'].includes(next)) return;
      active.current?.skipTransition();
      if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setStoredMode(next);
        return;
      }
      // Fade the previous paint, not each component. Gradients and shadows blend
      // too, without replacing hover, focus or entrance transitions.
      const root = document.documentElement;
      root.classList.add('theme-transition');
      const transition = document.startViewTransition(() => flushSync(() => setStoredMode(next)));
      active.current = transition;
      transition.finished.finally(() => {
        if (active.current === transition) {
          root.classList.remove('theme-transition');
          active.current = null;
        }
      });
    };
    return { theme, setTheme, mode, setMode, toggleMode: () => setMode(mode === 'dark' ? 'light' : 'dark') };
  }, [theme, setTheme, mode, setStoredMode]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
export const useTheme = () => useContext(ThemeContext);
