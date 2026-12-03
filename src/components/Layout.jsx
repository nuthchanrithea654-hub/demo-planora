import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../features/auth/AuthContext';
import {
  ArrowRight,
  CalendarHeart,
  CalendarDays,
  CheckSquare,
  LayoutDashboard,
  Sparkles,
} from 'lucide-react';

export function Brand({ light = false }) {
  return (
    <Link to="/" className={`brand ${light ? 'brand-light' : ''}`} aria-label="Planora home">
      <span className="brand-mark">
        <Sparkles size={19} strokeWidth={2.2} />
      </span>
      <span>
        planora<span className="brand-period">.</span>
      </span>
    </Link>
  );
}

const nav = [
  { to: '/', text: 'Home' },
  { to: '/templates', text: 'Templates' },
  { to: '/contact', text: 'Contact us' },
  { to: '/features', text: 'Features' },
];

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const { user, logout } = useAuth();
  const [authError, setAuthError] = useState('');
  const [scrolled, setScrolled] = useState(false);
  const menuRef = useRef(null);
  const toggleRef = useRef(null);
  useEffect(() => {
    const scroll = () => setScrolled(window.scrollY > 8);
    scroll();
    window.addEventListener('scroll', scroll, { passive: true });
    return () => window.removeEventListener('scroll', scroll);
  }, []);
  useEffect(() => {
    if (!menuOpen) return;
    const focusTimer = window.setTimeout(() => {
      menuRef.current?.querySelector('a')?.focus({ preventScroll: true });
    }, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 250);
    const close = (e) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        toggleRef.current?.focus();
      }
      if (e.key === 'Tab') {
        const items = [toggleRef.current, ...menuRef.current.querySelectorAll('a,button')];
        const index = items.indexOf(document.activeElement);
        if (e.shiftKey && index === 0) {
          e.preventDefault();
          items.at(-1).focus();
        } else if (!e.shiftKey && index === items.length - 1) {
          e.preventDefault();
          items[0].focus();
        }
      }
    };
    document.addEventListener('keydown', close);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', close);
    };
  }, [menuOpen]);
  useEffect(() => {
    setMenuOpen(false);
  }, [location]);
  return (
    <header className={`site-header ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="site-header-inner container">
        <Brand />
        <nav className="main-nav" aria-label="Main navigation">
          {nav.map((item) =>
            item.to.startsWith('/#') ? (
              <Link key={item.text} to={item.to}>
                {item.text}
              </Link>
            ) : (
              <NavLink end={item.to === '/'} key={item.text} to={item.to}>
                {item.text}
              </NavLink>
            ),
          )}
          <NavLink to="/studio">My studio</NavLink>
        </nav>
        <div className="header-actions">
          {user ? (
            <button
              className="text-link header-workspace logout-button"
              onClick={async () => {
                try {
                  await logout();
                } catch (e) {
                  setAuthError(e.message);
                }
              }}
            >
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
          <button
            ref={toggleRef}
            aria-controls="mobile-navigation"
            className={`menu-button ${menuOpen ? 'is-open' : ''}`} 
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-label="Toggle menu"
          >
            <span className="menu-bar" />
            <span className="menu-bar" />
            <span className="menu-bar" />
          </button>
        </div>
      </div>
      <div className={`mobile-menu-shell ${menuOpen ? 'is-open' : ''}`} inert={!menuOpen} aria-hidden={!menuOpen}>
        <nav
          ref={menuRef}
          id="mobile-navigation"
          className="mobile-menu"
          aria-label="Mobile navigation"
          onClick={(event) => {
            if (event.target.closest('a')) setMenuOpen(false);
          }}
        >
          <Link to="/">Home</Link>
          <Link to="/templates">Explore templates</Link>
          <Link to="/features">Features</Link>
          <Link to="/contact">Contact us</Link>
          {user ? (
            <button
              className="mobile-logout"
              onClick={async () => {
                try {
                  await logout();
                  setMenuOpen(false);
                } catch (e) {
                  setAuthError(e.message);
                }
              }}
            >
              Sign out · {user.name}
            </button>
          ) : (
            <Link to="/login">Login</Link>
          )}
          <Link to="/create">Get started</Link>
          <Link to="/studio">My studio</Link>
          <Link to="/calendar">Calendar</Link>
          <Link to="/tasks">Tasks</Link>
        </nav>
      </div>
      {authError && (
        <p role="alert" className="notice">
          {authError}
        </p>
      )}
    </header>
  );
}

export function Footer() {
  const { theme, setTheme } = useTheme();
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
          <Link to="/features">Features</Link>
          <Link to="/contact">Contact us</Link>
          <Link to="/templates">Templates</Link>
          <Link to="/studio">My studio</Link>
          <Link to="/calendar">Calendar</Link>
          <Link to="/tasks">Tasks</Link>
        </div>
        <div className="footer-bottom">
          © {new Date().getFullYear()} Planora · A student-built event planning concept{' '}
          <label className="theme-picker">
            Atmosphere{' '}
            <select value={theme} onChange={(e) => setTheme(e.target.value)}>
              <option value="warm">Warm ivory</option>
              <option value="sage">Soft sage</option>
            </select>
          </label>
        </div>
      </div>
    </footer>
  );
}

export function StudioNav() {
  return (
    <div className="studio-nav" aria-label="Workspace views">
      <NavLink end to="/studio">
        <LayoutDashboard size={17} /> Overview
      </NavLink>
      <NavLink to="/calendar">
        <CalendarDays size={17} /> Calendar
      </NavLink>
      <NavLink to="/tasks">
        <CheckSquare size={17} /> Tasks
      </NavLink>
      <NavLink to="/templates">
        <CalendarHeart size={17} /> Templates
      </NavLink>
    </div>
  );
}

export function SectionIntro({ eyebrow, title, description, aside, headingAs: Heading = 'h2' }) {
  return (
    <div className="section-intro">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <Heading>{title}</Heading>
        {description && <p className="muted intro-desc">{description}</p>}
      </div>
      {aside && <div>{aside}</div>}
    </div>
  );
}

export function EmptyState({ icon, title, description, action }) {
  const Icon = icon ?? CalendarHeart;
  return (
    <div className="empty-state">
      <div className="empty-icon">
        <Icon size={28} />
      </div>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}

export function CopyLinkButton({ url, className = '' }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${url}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt('Copy invitation link:', `${window.location.origin}${url}`);
    }
  };
  return (
    <button type="button" onClick={copy} className={className || 'btn btn-outline'}>
      {copied ? 'Link copied!' : 'Copy invitation link'}
    </button>
  );
}
