import { useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowRight, Check, CheckCircle2, Heart, LoaderCircle, Sparkles } from 'lucide-react';
import InvitationDesign from '../../components/InvitationDesign';
import { useEvents } from '../../context/EventContext';
import { connected } from '../../services/apiClient';
import { attendance } from './confirmationCopy';
import { usePublicEvent } from '../../hooks/usePublicEvent';
import { PageLoader, ErrorState } from '../../components/feedback/Feedback';

export default function Invitation() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const detailsOnly = params.get('view') === 'details';
  const { events, rsvps, submitRsvp } = useEvents();
  const remote = usePublicEvent(slug);
  const event = connected ? remote.event : events.find((e) => e.slug === slug && e.published);
  const [values, setValues] = useState({
    name: '',
    email: '',
    status: 'going',
    guestCount: 1,
    dietary: '',
    message: '',
  });
  const [finished, setFinished] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const formRef = useRef(null);
  if (remote.loading) return <PageLoader />;
  if (remote.error) return <ErrorState message={remote.error} onRetry={remote.retry} />;
  if (!event)
    return (
      <main className="subpage">
        <div className="container invite-missing">
          <Sparkles size={32} />
          <h1>This invitation isn't available</h1>
          <p>The event may be a draft or the link may have changed.</p>
          <Link to="/" className="btn btn-dark">
            Explore Planora
          </Link>
        </div>
      </main>
    );
  const going = rsvps
    .filter((r) => r.eventId === event.id && r.status === 'going')
    .reduce((s, r) => s + Number(r.guestCount || 1), 0);
  const existingResponse = rsvps.find(
    (r) => r.eventId === event.id && r.email.toLowerCase() === values.email.trim().toLowerCase(),
  );
  const reservedByExisting =
    existingResponse?.status === 'going' ? Number(existingResponse.guestCount || 1) : 0;
  const remaining = Number(event.capacity) - going + reservedByExisting;
  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!connected && existingResponse) {
      setError('A response already exists. Contact the organizer to change it.');
      return;
    }
    const email = values.email.trim();
    const name = values.name.trim();
    if (!name || email.length > 254 || !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email)) {
      setError('Please add your name and a valid email address.');
      return;
    }
    if (event.rsvpDeadline && new Date(event.rsvpDeadline) < new Date()) {
      setError('The RSVP deadline has passed.');
      return;
    }
    const total =
      values.status === 'going' ? Number(event.rsvpSettings.guestCount ? values.guestCount : 1) : 0;
    if (
      !Number.isInteger(total) ||
      total < 0 ||
      (values.status === 'going' && (total < 1 || (!connected && total > remaining)))
    ) {
      setError('Sorry, this RSVP would exceed the available event capacity.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      const saved = await submitRsvp({
        ...values,
        name,
        email,
        eventId: event.id,
        slug: event.slug,
        guestCount: total,
      });
      setFinished(saved?.status || values.status);
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className="public-invitation">
      <div className={detailsOnly ? 'container invitation-details-layout' : 'container invitation-layout'}>
        <div className="invitation-main">
          <div className="invite-page-overline">
            <Sparkles size={17} /> A LITTLE SOMETHING SPECIAL, MADE WITH PLANORA
          </div>
          <InvitationDesign
            event={event}
            showButton={!detailsOnly && !finished}
            showHost={detailsOnly}
            onRsvp={() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          />
          <p className="public-attribution">
            Created with <Link to="/">Planora</Link>
          </p>
        </div>
        {!detailsOnly && <div className="rsvp-area" ref={formRef}>
          {finished ? (
            <div className="rsvp-success">
              <div className="success-circle">
                <CheckCircle2 size={36} />
              </div>
              <p className="eyebrow">RESPONSE RECEIVED</p>
              <h2>Thank you, {values.name.trim().split(' ')[0]}!</h2>
              <p>
                {attendance[finished].label} · {attendance[finished].message}
              </p>
            </div>
          ) : (
            <div className="rsvp-panel">
              <div className="rsvp-panel-heading">
                <span className="rsvp-heart">
                  <Heart size={20} />
                </span>
                <p className="eyebrow">YOU'RE INVITED</p>
                <h2>Will you join us?</h2>
                <p>It wouldn't be the same without you. Let us know!</p>
              </div>
              <form onSubmit={submit}>
                <label className="field">
                  Your full name *{' '}
                  <input
                    required
                    maxLength={120}
                    value={values.name}
                    onChange={(e) => setValues({ ...values, name: e.target.value })}
                    placeholder="Your name"
                  />
                </label>
                <label className="field">
                  Email address *{' '}
                  <input
                    type="email"
                    required
                    maxLength={254}
                    value={values.email}
                    onChange={(e) => setValues({ ...values, email: e.target.value })}
                    placeholder="you@example.com"
                  />
                </label>
                <fieldset className="attendance-fieldset">
                  <legend className="field-label">Can you make it?</legend>
                  <div className="attendance-choices">
                    {[
                      ['going', "Yes, I'll be there!"],
                      ['maybe', 'Maybe'],
                      ['declined', "Sorry, I can't make it"],
                    ].map(([status, label]) => (
                      <label key={status} className={values.status === status ? 'active' : ''}>
                        <input
                          type="radio"
                          name="attendance"
                          value={status}
                          checked={values.status === status}
                          onChange={() => setValues({ ...values, status })}
                        />
                        <span>{label}</span>
                        <Check size={17} aria-hidden="true" />
                      </label>
                    ))}
                  </div>
                </fieldset>
                {values.status === 'going' && event.rsvpSettings.guestCount && (
                  <label className="field">
                    How many people (including you)?{' '}
                    <input
                      min="1"
                      max={connected ? 100 : Math.max(1, remaining)}
                      type="number"
                      value={values.guestCount}
                      onChange={(e) => setValues({ ...values, guestCount: e.target.value })}
                    />
                  </label>
                )}
                {event.rsvpSettings.dietary && values.status === 'going' && (
                  <label className="field">
                    Any dietary notes?{' '}
                    <input
                      maxLength={200}
                      value={values.dietary}
                      onChange={(e) => setValues({ ...values, dietary: e.target.value })}
                      placeholder="Optional"
                    />
                  </label>
                )}
                {event.rsvpSettings.message && (
                  <label className="field">
                    A little note for the host (optional){' '}
                    <textarea
                      rows="3"
                      maxLength={500}
                      value={values.message}
                      onChange={(e) => setValues({ ...values, message: e.target.value })}
                      placeholder="Your message..."
                    />
                  </label>
                )}
                {!connected && values.status === 'going' && remaining <= 0 && (
                  <p className="inline-error">
                    This event is currently at capacity. You can still reply that you cannot attend.
                  </p>
                )}
                {error && (
                  <p className="inline-error" role="alert">
                    {error}
                  </p>
                )}
                <button
                  disabled={busy || (!connected && values.status === 'going' && remaining <= 0)}
                  type="submit"
                  className="btn btn-dark btn-block"
                >
                  {busy ? (
                    <>
                      <LoaderCircle className="spin" size={17} /> Sending response...
                    </>
                  ) : (
                    <>
                      Send my RSVP <ArrowRight size={17} />
                    </>
                  )}
                </button>
                <p className="rsvp-privacy">
                  {connected
                    ? 'No account needed. Your response is shared securely with the organizer. Contact them to change a submitted reply.'
                    : 'Demo mode: your response is saved only in this browser.'}
                </p>
              </form>
            </div>
          )}
        </div>}
      </div>
    </main>
  );
}
