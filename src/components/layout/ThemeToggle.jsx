import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

export function ThemeIcon({ size = 17 }) {
  return (
    <span className="theme-icon" aria-hidden="true">
      <Sun className="theme-sun" size={size} />
      <Moon className="theme-moon" size={size} />
    </span>
  );
}

export default function ThemeToggle() {
  const { mode, toggleMode } = useTheme();
  const dark = mode === 'dark';
  return (
    <button
      type="button"
      className="theme-toggle"
      aria-label="Dark mode"
      aria-pressed={dark}
      title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={toggleMode}
    >
      <ThemeIcon />
    </button>
  );
}
