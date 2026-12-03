import { Check } from 'lucide-react';
import CoverImageField from './CoverImageField';
import SignatureStar from '../../../../components/ui/SignatureStar';
import { findTemplate, templates } from '../../../../data/templates';

const accentSwatches = ['#b36e8b', '#da7955', '#718e71', '#456f82', '#62568b'];
const coverStyles = [
  { id: 'default', label: 'Signature', symbol: <SignatureStar /> },
  { id: 'arches', label: 'Arches', symbol: '◒' },
  { id: 'soft', label: 'Soft bloom', symbol: '✿' },
  { id: 'graphic', label: 'Graphic', symbol: '✦' },
];

// Step 2: template, accent color and cover. Stays mounted while hidden so an upload in progress survives.
export default function AppearanceStep({ form, hidden, onChange, onChooseTemplate, onChooseCover, onCoverImage, onUploadBusy }) {
  const template = findTemplate(form.templateId);
  return (
    <div className="builder-fields" hidden={hidden}>
      <div className="field-title">
        <h2>Give it character</h2>
        <p>Choose the mood, cover design, and finishing touches.</p>
      </div>
      <p className="field">Invitation style</p>
      <div className="theme-choices">
        {templates.map((t) => (
          <button
            key={t.id}
            onClick={() => onChooseTemplate(t.id)}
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
        {[template.accent, ...accentSwatches].map((color, i) => (
          <button
            aria-label={`Select color ${color}`}
            title={color}
            key={`${i}-${color}`}
            onClick={() => onChange('accentColor', color)}
            type="button"
            className={`palette-dot ${form.accentColor === color ? 'is-active' : ''}`}
            style={{ background: color }}
          />
        ))}
        <label className="custom-color">
          Custom{' '}
          <input
            aria-label="Custom accent color"
            type="color"
            value={form.accentColor}
            onChange={(e) => onChange('accentColor', e.target.value)}
          />
        </label>
      </div>
      <p className="field">Cover artwork</p>
      <div className="cover-choices">
        {coverStyles.map((cover) => (
          <button
            type="button"
            onClick={() => onChooseCover(cover.id)}
            className={`cover-choice cover-choice-${cover.id} ${form.coverStyle === cover.id && !form.coverImage ? 'selected' : ''}`}
            key={cover.id}
          >
            <span>{cover.symbol}</span>
            <small>{cover.label}</small>
          </button>
        ))}
      </div>
      <CoverImageField
        value={form.coverImage}
        onChange={onCoverImage}
        onBusyChange={onUploadBusy}
        onPreviewChange={(url) => onChange('coverPreview', url)}
      />
    </div>
  );
}
