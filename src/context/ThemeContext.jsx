import { createContext, useContext, useEffect } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
const ThemeContext = createContext(null);
export function ThemeProvider({ children }) {
  const [theme, setTheme] = useLocalStorage('planora:theme', 'warm');
  const selected = theme === 'sage' ? 'sage' : 'warm';
  useEffect(() => {
    document.documentElement.dataset.theme = selected;
  }, [selected]);
  return (
    <ThemeContext.Provider value={{ theme: selected, setTheme }}>{children}</ThemeContext.Provider>
  );
}
export const useTheme = () => useContext(ThemeContext);
