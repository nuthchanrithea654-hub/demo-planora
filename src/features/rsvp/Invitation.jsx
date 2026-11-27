import { useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Check, CheckCircle2, Heart, LoaderCircle, Sparkles } from 'lucide-react';
import InvitationDesign from '../../components/InvitationDesign';
import { useEvents } from '../../context/EventContext';
import { connected } from '../../services/apiClient';
import { usePublicEvent } from '../../hooks/usePublicEvent';
import { PageLoader, ErrorState } from '../../components/feedback/Feedback';

export default function Invitation() {
  const { slug } = useParams();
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
    const email = values.email.trim();
    const name = values.name.trim();
    if (!name || !/^\S+@\S+\.\S+$/.test(email)) {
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
      await submitRsvp({
        ...values,
        name,
        email,
        eventId: event.id,
        slug: event.slug,
        guestCount: total,
      });
      setFinished(true);
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className="public-invitation">
      <div className="container invitation-layout">
        <div className="invitation-main">
          <div className="invite-page-overline">
            <Sparkles size={17} /> A LITTLE SOMETHING SPECIAL, MADE WITH PLANORA
          </div>
          <InvitationDesign
            event={event}
            showButton={!finished}
            onRsvp={() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          />
          <p className="public-attribution">
            Created with <Link to="/">Planora ✳</Link>
          </p>
        </div>
        <div className="rsvp-area" ref={formRef}>
          {finished ? (
            <div className="rsvp-success">
              <div className="success-circle">
                <CheckCircle2 size={36} />
              </div>
              <p className="eyebrow">RESPONSE RECEIVED</p>
              <h2>Thank you, {values.name.trim().split(' ')[0]}!</h2>
              <p>
                {values.status === 'going'
                  ? `We're so glad you can join ${event.title}.`
                  : 'Thanks for letting the organizer know.'}
              </p>
              {!connected && (
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => {
                    setFinished(false);
                    setError('');
                  }}
                >
                  Update my response <ArrowRight size={16} />
                </button>
              )}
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
                <p className="field-label">Can you make it?</p>
                <label className="field">
                  <span>Maybe</span>
                  <input
                    type="radio"
                    name="attendance"
                    checked={values.status === 'maybe'}
                    onChange={() => setValues({ ...values, status: 'maybe' })}
                  />
                </label>
                <div className="attendance-choices">
                  <label className={values.status === 'going' ? 'active' : ''}>
                    <input
                      type="radio"
                      name="attendance"
                      checked={values.status === 'going'}
                      onChange={() => setValues({ ...values, status: 'going' })}
                    />
                    <span>Yes, I'll be there!</span>
                    <Check size={17} />
                  </label>
                  <label className={values.status === 'declined' ? 'active' : ''}>
                    <input
                      type="radio"
                      name="attendance"
                      checked={values.status === 'declined'}
                      onChange={() => setValues({ ...values, status: 'declined' })}
                    />
                    <span>Sorry, I can't make it</span>
                    <Check size={17} />
                  </label>
                </div>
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
        </div>
      </div>
    </main>
  );
}
