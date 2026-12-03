import { ArrowRight, LoaderCircle } from 'lucide-react';

function primaryLabel(tab, busy, published) {
  if (tab === 'details') return 'Next: Customize design';
  if (busy) return 'Saving…';
  return published ? 'Update event' : 'Publish event';
}

export default function BuilderActions({ tab, error, busy, locked, published, onBack, onSaveDraft, onPrimary }) {
  const spinner = busy ? <LoaderCircle className="spin" size={16} /> : null;
  return (
    <div className="builder-bottom">
      {error && (
        <p role="alert" className="inline-error">
          {error}
        </p>
      )}
      <div className="builder-action-row">
        {tab !== 'details' && (
          <button type="button" className="btn btn-outline" disabled={locked} onClick={onBack}>
            Back → Event details
          </button>
        )}
        <button type="button" className="btn btn-outline" disabled={locked} onClick={onSaveDraft}>
          {spinner} {published ? 'Save changes' : 'Save draft'}
        </button>
        <button type="button" className="btn btn-dark" disabled={locked} onClick={onPrimary}>
          {spinner}
          {primaryLabel(tab, busy, published)} <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}
