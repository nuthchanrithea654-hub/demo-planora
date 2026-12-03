import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ErrorState, PageLoader } from '../../components/feedback/Feedback';
import { api } from '../../services/apiClient';
import { attendance } from './confirmationCopy';

export default function Confirmation() {
  const { hash } = useLocation();
  return <Receipt key={hash} token={hash.slice(1)} />;
}

function Receipt({ token }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    api('/public/rsvp/confirmation', {
      method: 'POST', body: { token }, signal: controller.signal, cache: 'no-store', retry: false,
    }).then(result => {
      if (!controller.signal.aborted) setData(result);
    }).catch(err => {
      if (!controller.signal.aborted) setError(err.message);
    });
    return () => controller.abort();
  }, [token]);
  if (error) return <ErrorState message={error} onRetry={() => window.location.reload()} />;
  if (!data) return <PageLoader />;
  const { event, name, status, guestCount } = data;
  return (
    <main className="subpage container">
      <div className="rsvp-success">
        <p className="eyebrow">RSVP confirmation</p>
        <h1>{event.title}</h1>
        <p>{name} · {attendance[status].label} · Guests: {guestCount}</p>
        <p>{attendance[status].message}</p>
        <p>{event.date} at {event.time} ({event.timezone || 'Asia/Phnom_Penh'})</p>
        <p>{event.location}</p>
        <Link className="btn btn-dark" to={'/invite/' + encodeURIComponent(event.slug) + '?view=details'}>View event details</Link>
      </div>
    </main>
  );
}
