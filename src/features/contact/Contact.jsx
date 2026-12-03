import { useState } from 'react';
import { LoaderCircle, Mail, Phone } from 'lucide-react';
import { api, connected } from '../../services/apiClient';
import { useToast } from '../../components/feedback/Feedback';
export default function Contact() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '', website: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const notify = useToast();
  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await api('/contact', { method: 'POST', body: form });
      setSent(true);
      notify('Your message has been saved.');
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className="subpage">
      <div className="container contact-layout">
        <section>
          <p className="eyebrow">LET’S TALK</p>
          <h1>
            Good gatherings begin
            <br />
            with a conversation.
          </h1>
          <p className="muted">Have a question or an idea for Planora? We’d love to hear it.</p>
          <p>
            <Mail size={18} />{' '}
            {import.meta.env.VITE_CONTACT_EMAIL || 'Contact email : planora168@gmail.com'}
          </p>
          <p>
            <Phone size={18} />{' '}
            {import.meta.env.VITE_CONTACT_PHONE || 'Contact phone : +855 (012) 345-6789'}
          </p>
        </section>
        <section className="detail-box">
          {sent ? (
            <div role="status">
              <h2>Thank you for reaching out.</h2>
              <p>Your message has been securely saved for the team.</p>
              <button type="button"
                className="btn btn-outline"
                onClick={() => {
                  setSent(false);
                  setForm({ name: '', email: '', subject: '', message: '', website: '' });
                }}
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={submit}>
              <h2>A little note to our team</h2>
              {!connected && (
                <p className="notice">
                  The contact form will be available when the API is connected.
                </p>
              )}
              {[
                { key: 'name', label: 'Your name', max: 80 },
                { key: 'email', label: 'Email', type: 'email', max: 254 },
                { key: 'subject', label: 'Subject', max: 120 },
              ].map((f) => (
                <label className="field" key={f.key}>
                  {f.label}
                  <input
                    required
                    type={f.type || 'text'}
                    maxLength={f.max}
                    value={form[f.key]}
                    onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                  />
                </label>
              ))}
              <label className="field">
                <span>Message</span>
                <textarea
                  required
                  rows={4}
                  maxLength={4000}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                />
              </label>
              <label className="honeypot" aria-hidden="true">
                <span>Website</span>
                <input
                  tabIndex={-1}
                  autoComplete="off"
                  value={form.website}
                  onChange={(e) => setForm({ ...form, website: e.target.value })}
                />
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
          )}
        </section>
      </div>
    </main>
  );
}
