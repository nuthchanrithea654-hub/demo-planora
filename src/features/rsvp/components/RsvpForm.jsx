import { ArrowRight, Heart, LoaderCircle } from 'lucide-react';
import { connected } from '../../../services/apiClient';
import AttendanceChoices from './AttendanceChoices';

// Presentational RSVP form. Which optional questions appear follows the organizer's RSVP settings.
export default function RsvpForm({ settings, values, change, submit, busy, error, remaining, full }) {
  const going = values.status === 'going';
  const input = (key) => (e) => change(key, e.target.value);
  return (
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
          <input required maxLength={120} value={values.name} onChange={input('name')} placeholder="Your name" />
        </label>
        <label className="field">
          Email address *{' '}
          <input
            type="email"
            required
            maxLength={254}
            value={values.email}
            onChange={input('email')}
            placeholder="you@example.com"
          />
        </label>
        <AttendanceChoices value={values.status} onChange={(status) => change('status', status)} />
        {going && settings.guestCount && (
          <label className="field">
            How many people (including you)?{' '}
            <input
              min="1"
              max={connected ? 100 : Math.max(1, remaining)}
              type="number"
              value={values.guestCount}
              onChange={input('guestCount')}
            />
          </label>
        )}
        {settings.dietary && going && (
          <label className="field">
            Any dietary notes?{' '}
            <input maxLength={200} value={values.dietary} onChange={input('dietary')} placeholder="Optional" />
          </label>
        )}
        {settings.message && (
          <label className="field">
            A little note for the host (optional){' '}
            <textarea
              rows="3"
              maxLength={500}
              value={values.message}
              onChange={input('message')}
              placeholder="Your message..."
            />
          </label>
        )}
        {full && (
          <p className="inline-error">
            This event is currently at capacity. You can still reply that you cannot attend.
          </p>
        )}
        {error && (
          <p className="inline-error" role="alert">
            {error}
          </p>
        )}
        <button disabled={busy || full} type="submit" className="btn btn-dark btn-block">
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
  );
}
