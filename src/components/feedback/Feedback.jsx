import { Component, createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { LoaderCircle } from 'lucide-react';
export function PageLoader() {
  return (
    <main className="container loading-page" role="status">
      <LoaderCircle className="spin" />
      <p>Preparing your space…</p>
      <div className="loading-grid">
        {[1, 2, 3].map((i) => (
          <div className="skeleton" key={i} />
        ))}
      </div>
    </main>
  );
}
export function ErrorState({ message, onRetry }) {
  return (
    <main className="container loading-page" role="alert">
      <h1>A little interruption</h1>
      <p>{message}</p>
      <button type="button" className="btn btn-dark" onClick={onRetry}>
        Try again
      </button>
    </main>
  );
}
export class ErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    return this.state.error ? (
      <ErrorState
        message="This page could not be displayed. Your saved data is still available."
        onRetry={() => window.location.reload()}
      />
    ) : (
      this.props.children
    );
  }
}
const ToastContext = createContext(null);
export function ToastProvider({ children }) {
  const [toast, setToast] = useState('');
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);
  const notify = useCallback((message) => {
    setToast(message);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(''), 4500);
  }, []);
  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div className="toast" role="status" aria-live="polite">
        {toast}
      </div>
    </ToastContext.Provider>
  );
}
export const useToast = () => useContext(ToastContext);
