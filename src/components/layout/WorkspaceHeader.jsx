import SignatureStar from '../ui/SignatureStar';

// The heading shared by the organizer workspace pages (studio, calendar, tasks).
export default function WorkspaceHeader({ eyebrow, title, description, action }) {
  return (
    <div className="workspace-header">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>
          {title}{' '}
          <span className="heading-spark">
            <SignatureStar />
          </span>
        </h1>
        <p className="muted">{description}</p>
      </div>
      {action}
    </div>
  );
}
