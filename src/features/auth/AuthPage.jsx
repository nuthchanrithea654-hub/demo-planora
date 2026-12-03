import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LoaderCircle, Sparkles } from 'lucide-react';
import { useAuth } from './AuthContext';
import { connected } from '../../services/apiClient';
export default function AuthPage({ register = false }) {
  const { authenticate } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({ name: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(location.state?.error || '');
  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await authenticate(register ? 'register' : 'login', values);
      const target = location.state?.from;
      navigate(target?.startsWith('/') && !target.startsWith('//') ? target : '/studio', {
        replace: true,
      });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className="subpage">
      <div className="auth-layout container">
        <div className="auth-story">
          <p className="eyebrow">ROOM FOR SOMETHING WONDERFUL</p>
          <h1>
            Your people.
            <br />
            Your plans.
            <br />
            <em>One lovely space.</em>
          </h1>
          <p>Create the invitation, collect the replies, and enjoy the moments in between.</p>
          <Sparkles size={48} />
        </div>
        <section className="detail-box auth-card">
          <h2>{register ? 'Create your account' : 'Welcome back'}</h2>
          <p className="muted">
            {register
              ? 'A thoughtful start to your next gathering.'
              : 'Your next great gathering is waiting.'}
          </p>
          {!connected && (
            <p className="notice">
              Accounts require a configured API. You can explore the{' '}
              <Link to="/studio">browser demo</Link> now.
            </p>
          )}
          <form onSubmit={submit}>
            {register && (
              <label className="field">
                <span>Your name</span>
                <input
                  autoComplete="name"
                  required
                  maxLength={80}
                  value={values.name}
                  onChange={(e) => setValues({ ...values, name: e.target.value })}
                />
              </label>
            )}
            <label className="field">
              <span>Email</span>
              <input
                autoComplete="email"
                type="email"
                required
                maxLength={254}
                value={values.email}
                onChange={(e) => setValues({ ...values, email: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Password</span>
              <input
                autoComplete={register ? 'new-password' : 'current-password'}
                type="password"
                required
                minLength={12}
                maxLength={72}
                value={values.password}
                onChange={(e) => setValues({ ...values, password: e.target.value })}
              />
              <small>Use 12–72 characters.</small>
            </label>
            {!register && (
              <Link className="text-link underline-link" to="/forgot-password">
                Forgot password?
              </Link>
            )}
            {error && (
              <p className="inline-error" role="alert">
                {error}
              </p>
            )}
            <button type="submit" className="btn btn-dark btn-block" disabled={busy || !connected}>
              {busy && <LoaderCircle className="spin" size={16} />}{' '}
              {register ? 'Create account' : 'Sign in'}
            </button>
          </form>
          <p>
            {register ? 'Already have an account?' : 'New to Planora?'}{' '}
            <Link
              className="underline-link"
              state={location.state}
              to={register ? '/login' : '/register'}
            >
              {register ? 'Sign in' : 'Get started'}
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}
