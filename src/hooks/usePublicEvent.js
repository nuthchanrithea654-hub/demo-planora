import { useEffect, useState } from 'react';
import { api, connected } from '../services/apiClient';
export function usePublicEvent(slug) {
  const [state, setState] = useState({
    event: null,
    loading: connected,
    error: '',
  });
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (!connected) return;
    const controller = new AbortController();
    setState({ event: null, loading: true, error: '' });
    api(`/public/events/${encodeURIComponent(slug)}`, {
      signal: controller.signal,
    })
      .then((event) => {
        if (!controller.signal.aborted) setState({ event, loading: false, error: '' });
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setState({ event: null, loading: false, error: error.message });
      });
    return () => controller.abort();
  }, [slug, version]);
  return { ...state, retry: () => setVersion((v) => v + 1) };
}
