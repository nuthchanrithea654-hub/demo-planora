import { Link } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';
import Brand from './Brand';

const links = [
  ['/features', 'Features'],
  ['/contact', 'Contact us'],
  ['/templates', 'Templates'],
  ['/studio', 'My studio'],
  ['/calendar', 'Calendar'],
  ['/tasks', 'Tasks'],
];

export default function Footer() {
  const { theme, setTheme, mode, setMode } = useTheme();
  // One appearance state: the footer picks an atmosphere, and Plum night is dark mode.
  const chooseAtmosphere = (value) => {
    if (value === 'dark') return setMode('dark');
    setTheme(value);
    setMode('light');
  };
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div>
          <Brand light />
          <p>
            Small details. Beautiful gatherings.
            <br />A space to bring everyone together.
          </p>
        </div>
        <div className="footer-links">
          {links.map(([to, text]) => (
            <Link key={to} to={to}>
              {text}
            </Link>
          ))}
        </div>
        <div className="footer-bottom">
          © {new Date().getFullYear()} Planora · A student-built event planning concept{' '}
          <label className="theme-picker">
            Atmosphere{' '}
            <select
              value={mode === 'dark' ? 'dark' : theme}
              onChange={(e) => chooseAtmosphere(e.target.value)}
            >
              <option value="warm">Warm ivory</option>
              <option value="sage">Soft sage</option>
              <option value="dark">Plum night (dark)</option>
            </select>
          </label>
        </div>
      </div>
    </footer>
  );
}
