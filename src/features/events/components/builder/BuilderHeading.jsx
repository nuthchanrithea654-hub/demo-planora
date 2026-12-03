import { Link } from 'react-router-dom';
import { ArrowLeft, Sparkles } from 'lucide-react';

export default function BuilderHeading({ existing }) {
  return (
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
  );
}
