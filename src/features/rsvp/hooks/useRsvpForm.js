import { useState } from 'react';
import { connected } from '../../../services/apiClient';
import { findExistingResponse, partySize, remainingSeats, rsvpProblem } from '../utils/rsvpRules';

const emptyReply = { name: '', email: '', status: 'going', guestCount: 1, dietary: '', message: '' };

// Guest reply state and submission. event may be undefined while the invitation loads.
export function useRsvpForm(event, rsvps, submitRsvp) {
  const [values, setValues] = useState(emptyReply);
  const [finished, setFinished] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const existingResponse = event && findExistingResponse(rsvps, event.id, values.email);
  const remaining = event ? remainingSeats(event, rsvps, existingResponse) : 0;
  const full = !connected && values.status === 'going' && remaining <= 0;

  const change = (key, value) => setValues((prev) => ({ ...prev, [key]: value }));
  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const problem = rsvpProblem({ values, event, existingResponse, remaining, connected });
    setError(problem);
    if (problem) return;
    setBusy(true);
    try {
      const saved = await submitRsvp({
        ...values,
        name: values.name.trim(),
        email: values.email.trim(),
        eventId: event.id,
        slug: event.slug,
        guestCount: partySize(values, event),
      });
      setFinished(saved?.status || values.status);
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setBusy(false);
    }
  };
  return { values, change, submit, finished, busy, error, remaining, full };
}
