import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import { useMobileMenu } from '../../hooks/useMobileMenu';
import { useScrolled } from '../../hooks/useScrolled';
import Brand from './Brand';
import MobileMenu from './MobileMenu';
import ThemeToggle from './ThemeToggle';

const navigation = [
  { to: '/', text: 'Home' },
  { to: '/templates', text: 'Templates' },
  { to: '/contact', text: 'Contact us' },
  { to: '/features', text: 'Features' },
  { to: '/studio', text: 'My studio' },
];

export default function Header() {
  const { user, logout } = useAuth();
  const menu = useMobileMenu();
  const scrolled = useScrolled();
  const [authError, setAuthError] = useState('');
  const signOut = async () => {
    try {
      await logout();
      menu.close();
    } catch (error) {
      setAuthError(error.message);
    }
  };
  return (
    <header className={`site-header ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="site-header-inner container">
        <Brand />
        <nav className="main-nav" aria-label="Main navigation">
          {navigation.map((item) => (
            <NavLink end={item.to === '/'} key={item.text} to={item.to}>
              {item.text}
            </NavLink>
          ))}
        </nav>
        <div className="header-actions">
          {user ? (
            <button type="button" className="text-link header-workspace logout-button" onClick={signOut}>
              Sign out · {user.name.split(' ')[0]}
            </button>
          ) : (
            <Link to="/login" className="text-link header-workspace">
              Login
            </Link>
          )}
          <Link to="/create" className="btn btn-dark btn-small">
            Get started <ArrowRight size={16} />
          </Link>
          <ThemeToggle />
          <button
            type="button"
            ref={menu.toggleRef}
            aria-controls="mobile-navigation"
            className={`menu-button ${menu.open ? 'is-open' : ''}`}
            onClick={menu.toggle}
            aria-expanded={menu.open}
            aria-label="Toggle menu"
          >
            <span className="menu-bar" />
            <span className="menu-bar" />
            <span className="menu-bar" />
          </button>
        </div>
      </div>
      <MobileMenu open={menu.open} menuRef={menu.menuRef} user={user} onSignOut={signOut} />
      {authError && (
        <p role="alert" className="notice">
          {authError}
        </p>
      )}
    </header>
  );
}
