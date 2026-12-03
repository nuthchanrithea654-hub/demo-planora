import { lazy, Suspense, useEffect, useRef } from 'react';
import { Link, Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import { Header, Footer } from './components/Layout';
import { PageLoader } from './components/feedback/Feedback';
import { Protected } from './features/auth/AuthContext';
const Home = lazy(() => import('./features/marketing/Home'));
const Templates = lazy(() => import('./features/invitations/Templates'));
const Builder = lazy(() => import('./features/events/pages/Builder'));
const Studio = lazy(() => import('./features/dashboard/Studio'));
const EventDetail = lazy(() => import('./features/events/pages/EventDetail'));
const Invitation = lazy(() => import('./features/rsvp/Invitation'));
const Confirmation = lazy(() => import('./features/rsvp/Confirmation'));
const Calendar = lazy(() => import('./features/calendar/Calendar'));
const Tasks = lazy(() => import('./features/tasks/Tasks'));
const Features = lazy(() => import('./features/marketing/Features'));
const Contact = lazy(() => import('./features/contact/Contact'));
const AuthPage = lazy(() => import('./features/auth/AuthPage'));
const PasswordRecovery = lazy(() => import('./features/auth/PasswordRecovery'));
function NavigationEffects() {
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
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('reveal-visible');
            observer.unobserve(entry.target);
          }
        }),
      { threshold: 0.08 },
    );
    const scan = () =>
      document
        .querySelectorAll(
          '.feature-box:not(.reveal),.template-card:not(.reveal),.cta-inner:not(.reveal),.step:not(.reveal)',
        )
        .forEach((el) => {
          el.classList.add('reveal');
          observer.observe(el);
        });
    const mutations = new MutationObserver(scan);
    mutations.observe(document.getElementById('root'), {
      childList: true,
      subtree: true,
    });
    scan();
    return () => {
      mutations.disconnect();
      observer.disconnect();
    };
  }, []);
  return null;
}
const protect = (element) => <Protected>{element}</Protected>;
export default function App() {
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <Header />
      <NavigationEffects />
      <div id="main-content" tabIndex={-1}>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/templates" element={<Templates />} />
            <Route path="/features" element={<Features />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/forgot-password" element={<PasswordRecovery key="forgot" />} />
            <Route path="/reset-password" element={<PasswordRecovery key="reset" reset />} />
            <Route path="/login" element={<AuthPage />} />
            <Route path="/register" element={<AuthPage register />} />
            <Route path="/create" element={protect(<Builder />)} />
            <Route path="/studio" element={protect(<Studio />)} />
            <Route path="/studio/events/:id" element={protect(<EventDetail />)} />
            <Route path="/studio/events/:id/edit" element={protect(<Builder />)} />
            <Route path="/invite/:slug" element={<Invitation />} />
            <Route path="/rsvp/confirmation" element={<Confirmation />} />
            <Route path="/calendar" element={protect(<Calendar />)} />
            <Route path="/tasks" element={protect(<Tasks />)} />
            <Route
              path="*"
              element={
                <main className="not-found">
                  <h1>That page wandered off.</h1>
                  <Link className="btn btn-dark" to="/">
                    Back to Planora
                  </Link>
                </main>
              }
            />
          </Routes>
        </Suspense>
      </div>
      <Footer />
    </div>
  );
}
