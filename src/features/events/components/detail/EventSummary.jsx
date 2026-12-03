import { CalendarDays, Clock3, MapPin } from 'lucide-react';
import { formatDate, timeLabel } from '../../../../utils/format';

export default function EventSummary({ event, attending, declined }) {
  return (
    <>
      <div className="detail-info-card">
        <div>
          <CalendarDays size={18} />
          <span>{formatDate(event.date)}</span>
        </div>
        <div>
          <Clock3 size={18} />
          <span>{timeLabel(event.time)}</span>
        </div>
        <div>
          <MapPin size={18} />
          <span>{event.location}</span>
        </div>
      </div>
      <div className="detail-mini-stats">
        <div>
          <strong>{attending}</strong>
          <span>Attending</span>
        </div>
        <div>
          <strong>{declined}</strong>
          <span>Declined</span>
        </div>
        <div>
          <strong>{Math.max(0, Number(event.capacity) - attending)}</strong>
          <span>Spots left</span>
        </div>
      </div>
    </>
  );
}
