import CoverImageField from '../../../components/CoverImageField';
import { restoreDraft } from '../../../utils/storedEvents';
import SignatureStar from '../../../components/SignatureStar';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleHelp,
  LoaderCircle,
  Monitor,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import InvitationDesign from '../../../components/InvitationDesign';
import { eventCategories, findTemplate, templates } from '../../../data/templates';
import { useEvents } from '../../../context/EventContext';
import { connected } from '../../../services/apiClient';
import { useToast } from '../../../components/feedback/Feedback';

const base = {
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  rsvpDeadline: '',
  title: '',
  description: '',
  category: 'Social',
  date: '',
  time: '18:00',
  location: '',
  capacity: 50,
  host: 'Your name',
  templateId: 'petal',
  accentColor: '#a56c6e',
  coverStyle: 'default',
  coverImage: '',
  coverImageId: '',
  published: false,
  rsvpSettings: { guestCount: true, dietary: false, message: true },
};

function readDraft() {
  try {
    return restoreDraft(JSON.parse(localStorage.getItem('planora:draft')));
  } catch {
    return {};
  }
}

export default function Builder() {
  const { id } = useParams();
  const notify = useToast();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { events, createEvent, updateEvent } = useEvents();
  const existing = events.find((e) => e.id === id);
  const initialTemplateId = params.get('template') || 'petal';
  const initialTemplate = findTemplate(initialTemplateId);
  const [form, setForm] = useState(() =>
    existing
      ? { ...base, ...existing }
      : {
          ...base,
          templateId: initialTemplate.id,
          category: initialTemplate.category,
          accentColor: initialTemplate.accent,
          ...(!params.has('template') ? readDraft() : {}),
        },
  );
  useEffect(() => {
    if (!id) {
      try {
        localStorage.setItem('planora:draft', JSON.stringify({ ...form, coverPreview: undefined }));
      } catch {}
    }
  }, [form, id]);
  const [previewMode, setPreviewMode] = useState('desktop');
  const [tab, setTab] = useState('details');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const submitting = useRef(false);
  const [uploadBusy, setUploadBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const theme = useMemo(() => findTemplate(form.templateId), [form.templateId]);

  const set = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
  };
  const chooseTemplate = (id) => {
    const next = findTemplate(id);
    setForm((prev) => ({
      ...prev,
      templateId: id,
      accentColor: next.accent,
      category: next.category,
    }));
  };
  const toggleOption = (key) =>
    setForm((prev) => ({
      ...prev,
      rsvpSettings: { ...prev.rsvpSettings, [key]: !prev.rsvpSettings[key] },
    }));
  const validateDetails = () => {
    const errors = {};
    for (const key of ['title', 'date', 'time', 'location', 'host']) {
      if (!String(form[key] || '').trim()) errors[key] = 'This field is required.';
    }
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(form.time)) errors.time = 'Enter a valid time.';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date) || Number.isNaN(Date.parse(form.date)))
      errors.date = 'Enter a valid date.';
    try {
      new Intl.DateTimeFormat('en', { timeZone: form.timezone });
      if (!form.timezone) throw new Error();
    } catch {
      errors.timezone = 'Enter a valid time zone, such as Asia/Phnom_Penh.';
    }
    if (
      !Number.isInteger(Number(form.capacity)) ||
      Number(form.capacity) < 1 ||
      Number(form.capacity) > 100000
    )
      errors.capacity = 'Enter a capacity between 1 and 100,000.';
    setFieldErrors(errors);
    if (Object.keys(errors).length) {
      setTab('details');
      setError('Please check the highlighted event details.');
      return false;
    }
    setError('');
    return true;
  };
  const next = () => {
    if (!busy && !uploadBusy && validateDetails()) setTab('design');
  };
  const save = async (published) => {
    if (submitting.current || uploadBusy) return;
    if (id && !existing) {
      setError('This event is not available. Return to your studio.');
      return;
    }
    if (!validateDetails()) return;
    if (form.coverImage) {
      try {
        if (new URL(form.coverImage).protocol !== 'https:') throw new Error();
      } catch {
        setError('Use a valid HTTPS cover image URL.');
        setTab('design');
        return;
      }
    }
    if (form.rsvpDeadline && Number.isNaN(Date.parse(form.rsvpDeadline))) {
      setError('Enter a valid RSVP deadline.');
      setTab('details');
      return;
    }
    submitting.current = true;
    setError('');
    setBusy(true);
    const data = {
      ...form,
      coverPreview: undefined,
      title: form.title.trim(),
      location: form.location.trim(),
      capacity: Number(form.capacity),
      published: existing?.published || published,
    };
    try {
      if (existing) {
        await updateEvent({ ...data, id: existing.id, slug: existing.slug });
        navigate(`/studio/events/${existing.id}`);
      } else {
        const event = await createEvent(data);
        navigate(`/studio/events/${event.id}`);
      }
      try {
        localStorage.removeItem('planora:draft');
      } catch {}
      notify(
        existing?.published
          ? 'Event updated.'
          : published
            ? 'Your event is published.'
            : 'Draft saved.',
      );
    } catch (error) {
      setError(error.message);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };

  return (
    <main className="builder-page">
      <div className="container builder-heading">
        <Link className="back-link" to={existing ? `/studio/events/${existing.id}` : '/templates'}>
          <ArrowLeft size={17} /> {existing ? 'Back to event' : 'All templates'}
        </Link>
        <div className="builder-title-line">
          <div>
            <p className="eyebrow">THE CREATIVE STUDIO</p>
            <h1>{existing ? 'Edit your event' : 'Make it your own.'}</h1>
            <p className="muted">A few thoughtful details make it uniquely yours.</p>
          </div>
          <span className="builder-step-pill">
            <Sparkles size={14} /> LIVE PREVIEW
          </span>
        </div>
      </div>
      <div className="container builder-layout">
        <section className="builder-panel" aria-label="Event editor">
          <div className="builder-tabs" role="group" aria-label="Editor sections">
            <button
              type="button"
              className={tab === 'details' ? 'tab-active' : ''}
              disabled={busy || uploadBusy}
              onClick={() => setTab('details')}
            >
              01 · Details
            </button>
            <button
              type="button"
              className={tab === 'design' ? 'tab-active' : ''}
              disabled={busy || uploadBusy}
              onClick={next}
            >
              02 · Design
            </button>
          </div>
          {tab === 'details' && (
            <div className="builder-fields">
              <div className="field-title">
                <h2>Set the scene</h2>
                <p>Tell your guests what they're gathering for.</p>
              </div>
              <label className="field">
                Event name{' '}
                <input
                  maxLength={80}
                  value={form.title}
                  aria-label="Event name"
                  aria-invalid={!!fieldErrors.title}
                  aria-describedby={fieldErrors.title ? 'title-error' : undefined}
                  onChange={(e) => set('title', e.target.value)}
                  placeholder="e.g. A Night in Bloom"
                />
                {fieldErrors.title && (
                  <small id="title-error" className="inline-error">
                    {fieldErrors.title}
                  </small>
                )}
              </label>
              <label className="field">
                Description{' '}
                <textarea
                  rows="4"
                  maxLength={600}
                  value={form.description}
                  onChange={(e) => set('description', e.target.value)}
                  placeholder="A little about the occasion..."
                />
              </label>
              <div className="field-two">
                <label className="field">
                  Date{' '}
                  <input
                    type="date"
                    value={form.date}
                    aria-label="Date"
                    aria-invalid={!!fieldErrors.date}
                    aria-describedby={fieldErrors.date ? 'date-error' : undefined}
                    onChange={(e) => set('date', e.target.value)}
                  />
                  {fieldErrors.date && (
                    <small id="date-error" className="inline-error">
                      {fieldErrors.date}
                    </small>
                  )}
                </label>
                <label className="field">
                  Start time{' '}
                  <input
                    type="time"
                    value={form.time}
                    aria-label="Start time"
                    aria-invalid={!!fieldErrors.time}
                    aria-describedby={fieldErrors.time ? 'time-error' : undefined}
                    onChange={(e) => set('time', e.target.value)}
                  />
                  {fieldErrors.time && (
                    <small id="time-error" className="inline-error">
                      {fieldErrors.time}
                    </small>
                  )}
                </label>
              </div>
              <label className="field">
                Time zone{' '}
                <input
                  required
                  value={form.timezone}
                  aria-label="Time zone"
                  aria-invalid={!!fieldErrors.timezone}
                  aria-describedby={fieldErrors.timezone ? 'timezone-error' : undefined}
                  onChange={(e) => set('timezone', e.target.value)}
                  placeholder="Asia/Phnom_Penh"
                />
                {fieldErrors.timezone && (
                  <small id="timezone-error" className="inline-error">
                    {fieldErrors.timezone}
                  </small>
                )}
              </label>
              <label className="field">
                <span>RSVP deadline (UTC, optional)</span>
                <input
                  type="datetime-local"
                  value={form.rsvpDeadline?.slice(0, 16) || ''}
                  onChange={(e) =>
                    set('rsvpDeadline', e.target.value ? `${e.target.value}:00.000Z` : '')
                  }
                />
              </label>
              <label className="field">
                Location{' '}
                <input
                  value={form.location}
                  aria-label="Location"
                  aria-invalid={!!fieldErrors.location}
                  aria-describedby={fieldErrors.location ? 'location-error' : undefined}
                  maxLength={120}
                  onChange={(e) => set('location', e.target.value)}
                  placeholder="Venue, city, or online"
                />
                {fieldErrors.location && (
                  <small id="location-error" className="inline-error">
                    {fieldErrors.location}
                  </small>
                )}
              </label>
              <div className="field-two">
                <label className="field">
                  Event type{' '}
                  <select value={form.category} onChange={(e) => set('category', e.target.value)}>
                    {eventCategories.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  Guest capacity{' '}
                  <input
                    type="number"
                    min="1"
                    max="100000"
                    value={form.capacity}
                    aria-label="Guest capacity"
                    aria-invalid={!!fieldErrors.capacity}
                    aria-describedby={fieldErrors.capacity ? 'capacity-error' : undefined}
                    onChange={(e) => set('capacity', e.target.value)}
                  />
                  {fieldErrors.capacity && (
                    <small id="capacity-error" className="inline-error">
                      {fieldErrors.capacity}
                    </small>
                  )}
                </label>
              </div>
              <label className="field">
                Hosted by{' '}
                <input
                  value={form.host}
                  aria-label="Hosted by"
                  aria-invalid={!!fieldErrors.host}
                  aria-describedby={fieldErrors.host ? 'host-error' : undefined}
                  maxLength={80}
                  onChange={(e) => set('host', e.target.value)}
                />
                {fieldErrors.host && (
                  <small id="host-error" className="inline-error">
                    {fieldErrors.host}
                  </small>
                )}
              </label>
            </div>
          )}
          {
            <div className="builder-fields" hidden={tab !== 'design'}>
              <div className="field-title">
                <h2>Give it character</h2>
                <p>Choose the mood, cover design, and finishing touches.</p>
              </div>
              <p className="field">Invitation style</p>
              <div className="theme-choices">
                {templates.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => chooseTemplate(t.id)}
                    type="button"
                    className={`theme-choice ${t.id === form.templateId ? 'selected' : ''}`}
                  >
                    <span className="theme-dot" style={{ background: t.bg, color: t.ink }}>
                      <span style={{ background: t.accent }} />
                    </span>
                    <strong>{t.name}</strong>
                    {t.id === form.templateId && <Check size={17} />}
                  </button>
                ))}
              </div>
              <p className="field">Accent color</p>
              <div className="palette-choices">
                {[theme.accent, '#b36e8b', '#da7955', '#718e71', '#456f82', '#62568b'].map(
                  (color, i) => (
                    <button
                      aria-label={`Select color ${color}`}
                      title={color}
                      key={`${i}-${color}`}
                      onClick={() => set('accentColor', color)}
                      type="button"
                      className={`palette-dot ${form.accentColor === color ? 'is-active' : ''}`}
                      style={{ background: color }}
                    />
                  ),
                )}
                <label className="custom-color">
                  Custom{' '}
                  <input
                    aria-label="Custom accent color"
                    type="color"
                    value={form.accentColor}
                    onChange={(e) => set('accentColor', e.target.value)}
                  />
                </label>
              </div>
              <p className="field">Cover artwork</p>
              <div className="cover-choices">
                {['default', 'arches', 'soft', 'graphic'].map((c) => (
                  <button
                    type="button"
                    onClick={() => {
                      set('coverStyle', c);
                      setForm((prev) => ({ ...prev, coverImage: '', coverImageId: '' }));
                    }}
                    className={`cover-choice cover-choice-${c} ${form.coverStyle === c && !form.coverImage ? 'selected' : ''}`}
                    key={c}
                  >
                    <span>
                      {c === 'default' ? (
                        <SignatureStar />
                      ) : c === 'arches' ? (
                        '◒'
                      ) : c === 'soft' ? (
                        '✿'
                      ) : (
                        '✦'
                      )}
                    </span>
                    <small>
                      {c === 'default'
                        ? 'Signature'
                        : c === 'arches'
                          ? 'Arches'
                          : c === 'soft'
                            ? 'Soft bloom'
                            : 'Graphic'}
                    </small>
                  </button>
                ))}
              </div>
              <CoverImageField
                value={form.coverImage}
                onChange={(image) => setForm((prev) => ({ ...prev, ...image }))}
                onBusyChange={setUploadBusy}
                onPreviewChange={(url) => set('coverPreview', url)}
              />
            </div>
          }
          {tab === 'design' && (
            <div className="builder-fields">
              <div className="field-title">
                <h2>Make responding easy</h2>
                <p>Guests can RSVP without signing in. Choose which details to collect.</p>
              </div>
              <div className="rsvp-setting-static">
                <Check size={18} />
                <span>
                  <strong>Name and email</strong>
                  <small>Always included so you can manage responses.</small>
                </span>
                <span className="required-label">Required</span>
              </div>
              {[
                {
                  key: 'guestCount',
                  name: 'Plus-ones',
                  hint: 'Allow guests to specify how many people are coming.',
                },
                {
                  key: 'dietary',
                  name: 'Dietary notes',
                  hint: 'Collect optional dietary preferences.',
                },
                {
                  key: 'message',
                  name: 'A note to the host',
                  hint: 'Let guests include a personal message.',
                },
              ].map((opt) => (
                <label className="setting-row" key={opt.key}>
                  <span>
                    <strong>{opt.name}</strong>
                    <small>{opt.hint}</small>
                  </span>
                  <input
                    type="checkbox"
                    aria-label={opt.name}
                    checked={!!form.rsvpSettings[opt.key]}
                    onChange={() => toggleOption(opt.key)}
                  />
                  <span className="switch-track" />
                </label>
              ))}
              <div className="builder-hint">
                <CircleHelp size={18} />
                <p>
                  {connected
                    ? 'Published invitations collect responses securely through the Planora API.'
                    : 'Demo mode: responses stay in this browser. Configure the API for shared invitations.'}
                </p>
              </div>
            </div>
          )}
          <div className="builder-bottom">
            {error && (
              <p role="alert" className="inline-error">
                {error}
              </p>
            )}
            <div className="builder-action-row">
              {tab !== 'details' && (
                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={busy || uploadBusy}
                  onClick={() => setTab('details')}
                >
                  Back → Event details
                </button>
              )}
              <button
                type="button"
                className="btn btn-outline"
                disabled={busy || uploadBusy}
                onClick={() => save(false)}
              >
                {busy ? <LoaderCircle className="spin" size={16} /> : null}{' '}
                {existing?.published ? 'Save changes' : 'Save draft'}
              </button>
              <button
                type="button"
                className="btn btn-dark"
                disabled={busy || uploadBusy}
                onClick={tab === 'details' ? next : () => save(true)}
              >
                {busy ? <LoaderCircle className="spin" size={16} /> : null}
                {tab === 'details'
                  ? 'Next: Customize design'
                  : busy
                    ? 'Saving…'
                    : existing?.published
                      ? 'Update event'
                      : 'Publish event'}{' '}
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </section>
        <section className="builder-preview-panel" aria-label="Live invitation preview">
          <div className="preview-topline">
            <strong>Invitation preview</strong>
            <div className="preview-switch">
              <button type="button"
                aria-label="Desktop preview"
                aria-pressed={previewMode === 'desktop'}
                className={previewMode === 'desktop' ? 'active' : ''}
                onClick={() => setPreviewMode('desktop')}
              >
                <Monitor size={17} />
              </button>
              <button type="button"
                aria-label="Mobile preview"
                aria-pressed={previewMode === 'mobile'}
                className={previewMode === 'mobile' ? 'active' : ''}
                onClick={() => setPreviewMode('mobile')}
              >
                <Smartphone size={17} />
              </button>
            </div>
          </div>
          <div className={`preview-stage ${previewMode === 'mobile' ? 'preview-mobile' : ''}`}>
            <InvitationDesign
              onRsvp={next}
              event={{ ...form, coverImage: form.coverPreview || form.coverImage }}
            />
          </div>
          <p className="preview-caption">
            A preview of the page your guests will see. Your changes appear as you type.
          </p>
        </section>
      </div>
    </main>
  );
}
