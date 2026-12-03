import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import Header from './components/layout/Header';
import Footer from './components/layout/Footer';
import NavigationEffects from './components/layout/NavigationEffects';
import NotFoundPage from './components/layout/NotFoundPage';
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
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </div>
      <Footer />
    </div>
  );
}
