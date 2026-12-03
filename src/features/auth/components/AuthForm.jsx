import { Link } from 'react-router-dom';
import { LoaderCircle } from 'lucide-react';
import { connected } from '../../../services/apiClient';

export default function AuthForm({ register, values, change, submit, busy, error }) {
  return (
    <form onSubmit={submit}>
      {register && (
        <label className="field">
          <span>Your name</span>
          <input autoComplete="name" required maxLength={80} value={values.name} onChange={change('name')} />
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
          onChange={change('email')}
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
          onChange={change('password')}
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
        {busy && <LoaderCircle className="spin" size={16} />} {register ? 'Create account' : 'Sign in'}
      </button>
    </form>
  );
}
