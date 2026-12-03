import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import InvitationDesign from '../../../../components/invitation/InvitationDesign';

export default function InvitationSidePreview({ event }) {
  return (
    <aside className="detail-side">
      <div className="detail-preview-title">
        Your invitation <span>LIVE PREVIEW</span>
      </div>
      <InvitationDesign event={event} compact showButton={false} />
      {event.published ? (
        <Link className="view-public-link" to={`/invite/${event.slug}`}>
          Open guest invitation <ArrowLeft className="rotate-arrow" size={16} />
        </Link>
      ) : (
        <p className="draft-note">
          This event is currently a draft. Publish it from the editor before sharing.
        </p>
      )}
    </aside>
  );
}
