import { Link } from 'react-router-dom';

export default function NewPasswordFields({ validToken, password, confirm, onPassword, onConfirm }) {
  return (
    <>
      {!validToken && (
        <p role="alert">
          This reset link is invalid. <Link to="/forgot-password">Request a new link.</Link>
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
          onChange={onPassword}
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
          onChange={onConfirm}
        />
      </label>
    </>
  );
}
