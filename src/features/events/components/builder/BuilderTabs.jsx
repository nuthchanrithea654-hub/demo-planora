export default function BuilderTabs({ tab, disabled, onDetails, onDesign }) {
  return (
    <div className="builder-tabs" role="group" aria-label="Editor sections">
      <button
        type="button"
        className={tab === 'details' ? 'tab-active' : ''}
        disabled={disabled}
        onClick={onDetails}
      >
        01 · Details
      </button>
      <button
        type="button"
        className={tab === 'design' ? 'tab-active' : ''}
        disabled={disabled}
        onClick={onDesign}
      >
        02 · Design
      </button>
    </div>
  );
}
