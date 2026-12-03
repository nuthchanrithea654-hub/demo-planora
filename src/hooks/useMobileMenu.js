import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

// Keeps focus inside the open menu, closes it on Escape or navigation, and returns focus to the toggle.
export function useMobileMenu() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const menuRef = useRef(null);
  const toggleRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const focusTimer = window.setTimeout(() => {
      menuRef.current?.querySelector('a')?.focus({ preventScroll: true });
    }, reducedMotion ? 0 : 250);
    const trapFocus = (event) => {
      const items = [toggleRef.current, ...menuRef.current.querySelectorAll('a,button')];
      const index = items.indexOf(document.activeElement);
      if (event.shiftKey && index === 0) {
        event.preventDefault();
        items.at(-1).focus();
      } else if (!event.shiftKey && index === items.length - 1) {
        event.preventDefault();
        items[0].focus();
      }
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        toggleRef.current?.focus();
      }
      if (event.key === 'Tab') trapFocus(event);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    setOpen(false);
  }, [location]);

  return { open, toggle: () => setOpen((value) => !value), close: () => setOpen(false), menuRef, toggleRef };
}
