import { useState } from 'react';
import { api } from '../../../services/apiClient';
import { useToast } from '../../../components/feedback/Feedback';

// website is a honeypot: people never see it, so the API rejects any message that fills it in.
const emptyMessage = { name: '', email: '', subject: '', message: '', website: '' };

export function useContactForm() {
  const notify = useToast();
  const [values, setValues] = useState(emptyMessage);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const change = (key) => (e) => setValues((prev) => ({ ...prev, [key]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await api('/contact', { method: 'POST', body: values });
      setSent(true);
      notify('Your message has been saved.');
    } catch (sendError) {
      setError(sendError.message);
    } finally {
      setBusy(false);
    }
  };
  const reset = () => {
    setSent(false);
    setValues(emptyMessage);
  };
  return { values, change, submit, busy, error, sent, reset };
}
