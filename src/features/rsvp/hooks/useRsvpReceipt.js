import { useEffect, useState } from 'react';
import { api } from '../../../services/apiClient';

// Looks up a guest's receipt with the single-purpose token from their confirmation email.
export function useRsvpReceipt(token) {
  const [receipt, setReceipt] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    api('/public/rsvp/confirmation', {
      method: 'POST',
      body: { token },
      signal: controller.signal,
      cache: 'no-store',
      retry: false,
    })
      .then((result) => {
        if (!controller.signal.aborted) setReceipt(result);
      })
      .catch((requestError) => {
        if (!controller.signal.aborted) setError(requestError.message);
      });
    return () => controller.abort();
  }, [token]);
  return { receipt, error };
}
