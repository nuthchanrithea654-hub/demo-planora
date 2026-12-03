import { createContext, useContext, useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { api, connected, setAccessToken } from '../../services/apiClient';
import { PageLoader } from '../../components/feedback/Feedback';
const AuthContext = createContext(null);
// Share the bootstrap request across StrictMode effect replay; refresh tokens are single-use.
let bootstrap;
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(connected);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!connected) return;
    let alive = true;
    bootstrap ??= api('/auth/refresh', { method: 'POST' }).catch((error) => {
      if (error.status === 401) return null;
      throw error;
    });
    const pending = bootstrap;
    pending
      .then((data) => {
        if (bootstrap !== pending) return;
        if (data) setAccessToken(data.accessToken);
        if (alive) setUser(data?.user || null);
      })
      .catch((e) => {
        if (alive && bootstrap === pending) setError(e.message);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);
  const authenticate = async (mode, values) => {
    const data = await api(`/auth/${mode}`, { method: 'POST', body: values });
    setAccessToken(data.accessToken);
    setUser(data.user);
    setError('');
    bootstrap = Promise.resolve(data);
  };
  const logout = async () => {
    await api('/auth/logout', { method: 'POST' });
    clearSession();
  };
  const clearSession = () => {
    setAccessToken(null);
    setUser(null);
    setError('');
    bootstrap = Promise.resolve(null);
  };
  return (
    <AuthContext.Provider value={{ user, loading, error, authenticate, logout, clearSession }}>
      {children}
    </AuthContext.Provider>
  );
}
export const useAuth = () => useContext(AuthContext);
export function Protected({ children }) {
  const { user, loading, error } = useAuth();
  const location = useLocation();
  if (!connected) return children;
  if (loading) return <PageLoader />;
  if (!user)
    return (
      <Navigate to="/login" state={{ from: location.pathname + location.search, error }} replace />
    );
  return children;
}
