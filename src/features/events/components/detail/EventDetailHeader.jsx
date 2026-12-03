import { Link } from 'react-router-dom';
import { ArrowLeft, Pencil } from 'lucide-react';
import CopyLinkButton from '../../../../components/ui/CopyLinkButton';
import StatusPill from '../../../../components/ui/StatusPill';

export default function EventDetailHeader({ event }) {
  return (
    <>
      <Link to="/studio" className="back-link">
        <ArrowLeft size={17} /> Back to studio
      </Link>
      <div className="detail-heading">
        <div>
          <p className="eyebrow">EVENT OVERVIEW</p>
          <h1>{event.title}</h1>
          <div className="detail-tags">
            <StatusPill published={event.published} />
            <span>{event.category}</span>
          </div>
        </div>
        <div className="detail-actions">
          <Link className="btn btn-outline" to={`/studio/events/${event.id}/edit`}>
            <Pencil size={16} /> Edit event
          </Link>
          {event.published && <CopyLinkButton className="btn btn-dark" url={`/invite/${event.slug}`} />}
        </div>
      </div>
    </>
  );
}
