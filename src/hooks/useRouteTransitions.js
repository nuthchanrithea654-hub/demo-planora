import { useEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

// After each navigation: restore scroll (or jump to #anchor), move focus to the new <main> for
// screen readers, and fade the page in unless reduced motion is requested.
export function useRouteTransitions() {
  const location = useLocation();
  const navigation = useNavigationType();
  const previous = useRef(null);
  const positions = useRef(new Map());
  useEffect(() => {
    let cancelled = false;
    const observer = new MutationObserver(prepare);
    let frame;
    function prepare() {
      const main = document.querySelector('main');
      if (!main || main.classList.contains('loading-page')) return;
      observer.disconnect();
      frame = requestAnimationFrame(() => {
        if (cancelled) return;
        const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
        const anchor =
          location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
        if (anchor) anchor.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth' });
        else
          window.scrollTo({
            top: navigation === 'POP' ? positions.current.get(location.key) || 0 : 0,
            behavior: 'instant',
          });
        if (previous.current !== null && !location.hash) {
          main.tabIndex = -1;
          main.focus({ preventScroll: true });
        }
        previous.current = location.key;
        if (!reduced)
          main.animate(
            [
              { opacity: 0.5, transform: 'translateY(6px)' },
              { opacity: 1, transform: 'translateY(0)' },
            ],
            { duration: 200, easing: 'ease-out' },
          );
      });
    }
    observer.observe(document.getElementById('root'), {
      childList: true,
      subtree: true,
    });
    prepare();
    const remember = () => positions.current.set(location.key, window.scrollY);
    window.addEventListener('scroll', remember, { passive: true });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', remember);
    };
  }, [location.key, location.hash, navigation]);
}
