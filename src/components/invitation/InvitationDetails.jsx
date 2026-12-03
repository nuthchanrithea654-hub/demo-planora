import { CalendarDays, MapPin } from 'lucide-react';
import { formatDate, timeLabel } from '../../utils/format';

export default function InvitationDetails({ event, compact, showHost }) {
  const iconSize = compact ? 14 : 17;
  return (
    <>
      <div className="invite-detail-row">
        <CalendarDays size={iconSize} />
        <span>
          {formatDate(event.date)} · {timeLabel(event.time)}
          {event.timezone && ` · ${event.timezone}`}
        </span>
      </div>
      <div className="invite-detail-row">
        <MapPin size={iconSize} />
        <span>{event.location || 'Your favorite place'}</span>
      </div>
      {showHost && event.host && <p>Hosted by {event.host}</p>}
    </>
  );
}
