import { useState } from 'react';
import { Monitor, Smartphone } from 'lucide-react';
import InvitationDesign from '../../../../components/invitation/InvitationDesign';

const modes = [
  { id: 'desktop', label: 'Desktop preview', icon: Monitor },
  { id: 'mobile', label: 'Mobile preview', icon: Smartphone },
];

export default function InvitationPreviewPanel({ form, onRsvp }) {
  const [mode, setMode] = useState('desktop');
  return (
    <section className="builder-preview-panel" aria-label="Live invitation preview">
      <div className="preview-topline">
        <strong>Invitation preview</strong>
        <div className="preview-switch">
          {modes.map(({ id, label, icon: Icon }) => (
            <button
              type="button"
              key={id}
              aria-label={label}
              aria-pressed={mode === id}
              className={mode === id ? 'active' : ''}
              onClick={() => setMode(id)}
            >
              <Icon size={17} />
            </button>
          ))}
        </div>
      </div>
      <div className={`preview-stage ${mode === 'mobile' ? 'preview-mobile' : ''}`}>
        <InvitationDesign
          onRsvp={onRsvp}
          event={{ ...form, coverImage: form.coverPreview || form.coverImage }}
        />
      </div>
      <p className="preview-caption">
        A preview of the page your guests will see. Your changes appear as you type.
      </p>
    </section>
  );
}
