import { Link, useSearchParams } from 'react-router-dom';
import { LoaderCircle } from 'lucide-react';
import { connected } from '../../services/apiClient';
import NewPasswordFields from './components/NewPasswordFields';
import { usePasswordRecovery } from './hooks/usePasswordRecovery';
import { isResetToken } from './recoveryRules';

export default function PasswordRecovery({ reset = false }) {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const validToken = isResetToken(token);
  const { values, change, submit, busy, error, message } = usePasswordRecovery({ reset, token });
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
              <NewPasswordFields
                validToken={validToken}
                password={values.password}
                confirm={values.confirm}
                onPassword={change('password')}
                onConfirm={change('confirm')}
              />
            ) : (
              <label className="field">
                <span>Email address</span>
                <input
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={254}
                  value={values.email}
                  onChange={change('email')}
                />
              </label>
            )}
            {error && (
              <p role="alert" className="inline-error">
                {error}
              </p>
            )}
            {!connected && <p className="notice">Password recovery requires a connected API.</p>}
            <button
              type="submit"
              className="btn btn-dark"
              disabled={busy || !connected || (reset && !validToken)}
            >
              {busy && <LoaderCircle size={16} className="spin" />}
              {reset ? 'Update password' : 'Request reset link'}
            </button>
          </form>
        )}
        <p className="recovery-back">
          <Link to="/login">Back to sign in</Link>
        </p>
      </section>
    </main>
  );
}
