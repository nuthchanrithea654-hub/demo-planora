import { useState } from 'react';
import { api } from '../../../services/apiClient';
import { useAuth } from '../AuthContext';
import { recoveryErrorMessage } from '../recoveryRules';

// Request a reset link (reset = false) or set a new password with an emailed token (reset = true).
export function usePasswordRecovery({ reset, token }) {
  const { clearSession } = useAuth();
  const [values, setValues] = useState({ email: '', password: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const change = (key) => (e) => setValues((prev) => ({ ...prev, [key]: e.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    setError('');
    if (reset && values.password !== values.confirm) {
      setError('Passwords must match.');
      return;
    }
    setBusy(true);
    try {
      const data = await api(reset ? '/auth/reset-password' : '/auth/forgot-password', {
        method: 'POST',
        body: reset ? { token, password: values.password } : { email: values.email.trim() },
      });
      setMessage(data.message);
      setValues((prev) => ({ ...prev, password: '', confirm: '' }));
      if (reset) {
        // The reset revoked every session; drop local state and the token from the address bar.
        clearSession();
        history.replaceState(null, '', '/reset-password');
      }
    } catch (requestError) {
      setError(recoveryErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  };
  return { values, change, submit, busy, error, message };
}
