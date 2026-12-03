import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { LoaderCircle } from 'lucide-react';
import { api, connected } from '../../services/apiClient';
import { useAuth } from './AuthContext';
export default function PasswordRecovery({ reset = false }) {
  const { clearSession } = useAuth();
  const [params] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const token = params.get('token') || '';
  const validToken = /^[a-f0-9]{64}$/.test(token);
  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    setError('');
    if (reset && password !== confirm) {
      setError('Passwords must match.');
      return;
    }
    setBusy(true);
    try {
      const data = await api(reset ? '/auth/reset-password' : '/auth/forgot-password', {
        method: 'POST',
        body: reset ? { token, password } : { email: email.trim() },
      });
      setMessage(data.message);
      setPassword('');
      setConfirm('');
      if (reset) {
        clearSession();
        history.replaceState(null, '', '/reset-password');
      }
    } catch (e) {
      if (e.status === 429) {
        const seconds = /^\d+$/.test(e.retryAfter || '') ? Number(e.retryAfter) : Number.NaN;
        const until = Date.parse(e.retryAfter || '');
        const wait = Number.isFinite(seconds) ? seconds : (until - Date.now()) / 1000;
        setError(Number.isFinite(wait) && wait > 0
          ? `Too many recovery attempts. Please wait ${Math.max(1, Math.ceil(wait / 60))} minute(s) before trying again.`
          : 'Too many recovery attempts. Please wait before trying again; recovery limits reset within an hour.');
      } else if (e.status === 503) {
        setError('Password recovery is temporarily unavailable. Please try again later. Repeated attempts may reach the recovery limit.');
      } else setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className="subpage recovery-page">
      <section className="container detail-box recovery-card">
        <p className="eyebrow">YOUR PLANORA ACCOUNT</p>
        <h1>{reset ? 'Choose a new password' : 'Forgot your password?'}</h1>
        {message ? (
          <p role="status">{message}</p>
        ) : (
          <form onSubmit={submit}>
            {reset ? (
              <>
                {!validToken && (
                  <p role="alert">
                    This reset link is invalid.{' '}
                    <Link to="/forgot-password">Request a new link.</Link>
                  </p>
                )}
                <label className="field">
                  <span>New password</span>
                  <input
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={12}
                    maxLength={72}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <small>Use 12–72 characters.</small>
                </label>
                <label className="field">
                  <span>Confirm password</span>
                  <input
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={12}
                    maxLength={72}
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                  />
                </label>
              </>
            ) : (
              <label className="field">
                <span>Email address</span>
                <input
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={254}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
            )}
            {error && (
              <p role="alert" className="inline-error">
                {error}
              </p>
            )}
            {!connected && <p className="notice">Password recovery requires a connected API.</p>}
            <button type="submit"
              className="btn btn-dark"
              disabled={busy || !connected || (reset && !validToken)}
            >
              {busy && <LoaderCircle size={16} className="spin" />}
              {reset ? 'Update password' : 'Request reset link'}
            </button>
          </form>
        )}
        <p className="recovery-back">
          <Link to="/login">
            Back to sign in
          </Link>
        </p>
      </section>
    </main>
  );
}
