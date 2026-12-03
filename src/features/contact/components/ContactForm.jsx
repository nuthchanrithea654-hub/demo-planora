import { LoaderCircle } from 'lucide-react';
import { connected } from '../../../services/apiClient';

const fields = [
  { key: 'name', label: 'Your name', max: 80 },
  { key: 'email', label: 'Email', type: 'email', max: 254 },
  { key: 'subject', label: 'Subject', max: 120 },
];

export default function ContactForm({ values, change, submit, busy, error }) {
  return (
    <form onSubmit={submit}>
      <h2>A little note to our team</h2>
      {!connected && <p className="notice">The contact form will be available when the API is connected.</p>}
      {fields.map((f) => (
        <label className="field" key={f.key}>
          {f.label}
          <input required type={f.type || 'text'} maxLength={f.max} value={values[f.key]} onChange={change(f.key)} />
        </label>
      ))}
      <label className="field">
        <span>Message</span>
        <textarea required rows={4} maxLength={4000} value={values.message} onChange={change('message')} />
      </label>
      <label className="honeypot" aria-hidden="true">
        <span>Website</span>
        <input tabIndex={-1} autoComplete="off" value={values.website} onChange={change('website')} />
      </label>
      {error && (
        <p role="alert" className="inline-error">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy || !connected} className="btn btn-dark">
        {busy && <LoaderCircle className="spin" size={16} />}Send message
      </button>
    </form>
  );
}
