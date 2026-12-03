import { eventCategories } from '../../../../data/templates';
import ValidatedField from './ValidatedField';

// Step 1: what, when and where. onChange(key, value) updates one form field.
export default function EventDetailsStep({ form, errors, onChange }) {
  const input = (key) => (e) => onChange(key, e.target.value);
  return (
    <div className="builder-fields">
      <div className="field-title">
        <h2>Set the scene</h2>
        <p>Tell your guests what they're gathering for.</p>
      </div>
      <ValidatedField label="Event name" name="title" error={errors.title}>
        {(aria) => (
          <input
            maxLength={80}
            value={form.title}
            aria-label="Event name"
            {...aria}
            onChange={input('title')}
            placeholder="e.g. A Night in Bloom"
          />
        )}
      </ValidatedField>
      <label className="field">
        Description{' '}
        <textarea
          rows="4"
          maxLength={600}
          value={form.description}
          onChange={input('description')}
          placeholder="A little about the occasion..."
        />
      </label>
      <div className="field-two">
        <ValidatedField label="Date" name="date" error={errors.date}>
          {(aria) => (
            <input type="date" value={form.date} aria-label="Date" {...aria} onChange={input('date')} />
          )}
        </ValidatedField>
        <ValidatedField label="Start time" name="time" error={errors.time}>
          {(aria) => (
            <input type="time" value={form.time} aria-label="Start time" {...aria} onChange={input('time')} />
          )}
        </ValidatedField>
      </div>
      <ValidatedField label="Time zone" name="timezone" error={errors.timezone}>
        {(aria) => (
          <input
            required
            value={form.timezone}
            aria-label="Time zone"
            {...aria}
            onChange={input('timezone')}
            placeholder="Asia/Phnom_Penh"
          />
        )}
      </ValidatedField>
      <label className="field">
        <span>RSVP deadline (UTC, optional)</span>
        <input
          type="datetime-local"
          value={form.rsvpDeadline?.slice(0, 16) || ''}
          onChange={(e) => onChange('rsvpDeadline', e.target.value ? `${e.target.value}:00.000Z` : '')}
        />
      </label>
      <ValidatedField label="Location" name="location" error={errors.location}>
        {(aria) => (
          <input
            value={form.location}
            aria-label="Location"
            {...aria}
            maxLength={120}
            onChange={input('location')}
            placeholder="Venue, city, or online"
          />
        )}
      </ValidatedField>
      <div className="field-two">
        <label className="field">
          Event type{' '}
          <select value={form.category} onChange={input('category')}>
            {eventCategories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <ValidatedField label="Guest capacity" name="capacity" error={errors.capacity}>
          {(aria) => (
            <input
              type="number"
              min="1"
              max="100000"
              value={form.capacity}
              aria-label="Guest capacity"
              {...aria}
              onChange={input('capacity')}
            />
          )}
        </ValidatedField>
      </div>
      <ValidatedField label="Hosted by" name="host" error={errors.host}>
        {(aria) => (
          <input value={form.host} aria-label="Hosted by" {...aria} maxLength={80} onChange={input('host')} />
        )}
      </ValidatedField>
    </div>
  );
}
