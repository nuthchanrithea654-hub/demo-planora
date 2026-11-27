import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleHelp,
  ImagePlus,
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
  published: false,
  rsvpSettings: { guestCount: true, dietary: false, message: true },
};

function readDraft() {
  try {
    return JSON.parse(localStorage.getItem('planora:draft')) || {};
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
        localStorage.setItem('planora:draft', JSON.stringify(form));
      } catch {}
    }
  }, [form, id]);
  const [previewMode, setPreviewMode] = useState('desktop');
  const [tab, setTab] = useState('details');
  const [error, setError] = useState('');
  const [imageError, setImageError] = useState('');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);
  const theme = useMemo(() => findTemplate(form.templateId), [form.templateId]);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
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
  const onImageSelected = (e) => {
    setImageError('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setImageError('Please choose an image file.');
      return;
    }
    if (file.size > 600 * 1024) {
      setImageError('For this browser-storage demo, choose an image under 600 KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => set('coverImage', typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => setImageError('The image could not be read. Please try another.');
    reader.readAsDataURL(file);
  };
  const save = async (published) => {
    if (busy) return;
    if (id && !existing) {
      setError('This event is not available. Return to your studio.');
      return;
    }
    if (!form.title.trim() || !form.date || !form.time || !form.location.trim()) {
      setError('Please complete the event name, date, time, and location before saving.');
      setTab('details');
      return;
    }
    if (!Number.isInteger(Number(form.capacity)) || Number(form.capacity) < 1) {
      setError('Capacity must be at least 1.');
      return;
    }
    setError('');
    setBusy(true);
    const data = {
      ...form,
      title: form.title.trim(),
      location: form.location.trim(),
      capacity: Number(form.capacity),
      published,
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
      notify(published ? 'Your event is published.' : 'Draft saved.');
    } catch (error) {
      setError(error.message);
    } finally {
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
              onClick={() => setTab('details')}
            >
              01 · Details
            </button>
            <button
              type="button"
              className={tab === 'design' ? 'tab-active' : ''}
              onClick={() => setTab('design')}
            >
              02 · Design
            </button>
            <button
              type="button"
              className={tab === 'rsvp' ? 'tab-active' : ''}
              onClick={() => setTab('rsvp')}
            >
              03 · RSVP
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
                  onChange={(e) => set('title', e.target.value)}
                  placeholder="e.g. A Night in Bloom"
                />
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
                    onChange={(e) => set('date', e.target.value)}
                  />
                </label>
                <label className="field">
                  Start time{' '}
                  <input
                    type="time"
                    value={form.time}
                    onChange={(e) => set('time', e.target.value)}
                  />
                </label>
              </div>
              <label className="field">
                Time zone{' '}
                <input
                  required
                  value={form.timezone}
                  onChange={(e) => set('timezone', e.target.value)}
                  placeholder="Asia/Phnom_Penh"
                />
              </label>
              <label className="field">
                RSVP deadline (UTC, optional)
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
                  maxLength={120}
                  onChange={(e) => set('location', e.target.value)}
                  placeholder="Venue, city, or online"
                />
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
                    onChange={(e) => set('capacity', e.target.value)}
                  />
                </label>
              </div>
              <label className="field">
                Hosted by{' '}
                <input
                  value={form.host}
                  maxLength={80}
                  onChange={(e) => set('host', e.target.value)}
                />
              </label>
            </div>
          )}
          {tab === 'design' && (
            <div className="builder-fields">
              <div className="field-title">
                <h2>Give it character</h2>
                <p>Choose the mood, cover design, and finishing touches.</p>
              </div>
              <label className="field">Invitation style</label>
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
              <label className="field">Accent color</label>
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
              <label className="field">Cover artwork</label>
              <div className="cover-choices">
                {['default', 'arches', 'soft', 'graphic'].map((c) => (
                  <button
                    type="button"
                    onClick={() => {
                      set('coverStyle', c);
                      set('coverImage', '');
                    }}
                    className={`cover-choice cover-choice-${c} ${form.coverStyle === c && !form.coverImage ? 'selected' : ''}`}
                    key={c}
                  >
                    <span>
                      {c === 'default' ? '✳' : c === 'arches' ? '◒' : c === 'soft' ? '✿' : '✦'}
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
              {connected ? (
                <label className="field">
                  Cover image URL (HTTPS)
                  <input
                    type="url"
                    value={form.coverImage}
                    onChange={(e) => set('coverImage', e.target.value)}
                    placeholder="https://your-image-host/cover.webp"
                  />
                </label>
              ) : (
                <div className="upload-panel">
                  <div className="upload-heading">
                    <ImagePlus size={20} />
                    <span>
                      <strong>Or bring your own cover</strong>
                      <small>JPG, PNG, or WebP · Under 600 KB</small>
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline btn-small"
                    onClick={() => fileRef.current?.click()}
                  >
                    Choose image
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    hidden
                    onChange={onImageSelected}
                  />
                </div>
              )}
              {form.coverImage && (
                <button className="reset-image" type="button" onClick={() => set('coverImage', '')}>
                  Remove uploaded cover
                </button>
              )}
              {imageError && (
                <p className="inline-error" role="alert">
                  {imageError}
                </p>
              )}
            </div>
          )}
          {tab === 'rsvp' && (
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
              <button
                type="button"
                className="btn btn-outline"
                disabled={busy}
                onClick={() => save(false)}
              >
                {busy ? <LoaderCircle className="spin" size={16} /> : null} Save draft
              </button>
              <button
                type="button"
                className="btn btn-dark"
                disabled={busy}
                onClick={() => save(true)}
              >
                {busy ? <LoaderCircle className="spin" size={16} /> : null}
                {existing ? 'Save & publish' : 'Publish event'} <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </section>
        <section className="builder-preview-panel" aria-label="Live invitation preview">
          <div className="preview-topline">
            <strong>Invitation preview</strong>
            <div className="preview-switch">
              <button
                aria-label="Desktop preview"
                aria-pressed={previewMode === 'desktop'}
                className={previewMode === 'desktop' ? 'active' : ''}
                onClick={() => setPreviewMode('desktop')}
              >
                <Monitor size={17} />
              </button>
              <button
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
            <InvitationDesign onRsvp={() => setTab('rsvp')} event={form} />
          </div>
          <p className="preview-caption">
            A preview of the page your guests will see. Your changes appear as you type.
          </p>
        </section>
      </div>
    </main>
  );
}
