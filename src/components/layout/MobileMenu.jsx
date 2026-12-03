import { Link } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

export default function MobileMenu({ open, menuRef, user, onSignOut }) {
  const { mode, toggleMode } = useTheme();
  return (
    <div className={`mobile-menu-shell ${open ? 'is-open' : ''}`} inert={!open} aria-hidden={!open}>
      <nav ref={menuRef} id="mobile-navigation" className="mobile-menu" aria-label="Mobile navigation">
        <Link to="/">Home</Link>
        <Link to="/templates">Explore templates</Link>
        <Link to="/features">Features</Link>
        <Link to="/contact">Contact us</Link>
        {user ? (
          <button type="button" className="mobile-logout" onClick={onSignOut}>
            Sign out · {user.name}
          </button>
        ) : (
          <Link to="/login">Login</Link>
        )}
        <Link to="/create">Get started</Link>
        <Link to="/studio">My studio</Link>
        <Link to="/calendar">Calendar</Link>
        <Link to="/tasks">Tasks</Link>
        <button
          type="button"
          className="mobile-theme-toggle"
          aria-pressed={mode === 'dark'}
          onClick={toggleMode}
        >
          <span>Dark mode</span>
          <span aria-hidden="true">{mode === 'dark' ? <Moon size={16} /> : <Sun size={16} />}</span>
        </button>
      </nav>
    </div>
  );
}
