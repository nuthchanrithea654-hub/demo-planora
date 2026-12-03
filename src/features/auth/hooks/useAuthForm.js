import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { safeReturnPath } from '../authRedirect';

export function useAuthForm(register) {
  const { authenticate } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({ name: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(location.state?.error || '');
  const change = (key) => (e) => setValues((prev) => ({ ...prev, [key]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await authenticate(register ? 'register' : 'login', values);
      navigate(safeReturnPath(location.state?.from), { replace: true });
    } catch (authError) {
      setError(authError.message);
    } finally {
      setBusy(false);
    }
  };
  return { values, change, submit, busy, error, returnState: location.state };
}
