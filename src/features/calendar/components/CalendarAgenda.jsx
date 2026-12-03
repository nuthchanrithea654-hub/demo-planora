import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays } from 'lucide-react';
import EmptyState from '../../../components/ui/EmptyState';
import { formatDate } from '../../../utils/format';

export default function CalendarAgenda({ selected, events }) {
  return (
    <aside className="calendar-side">
      <div className="calendar-side-heading">
        <div>
          <p className="eyebrow">IN YOUR PLANNER</p>
          <h3>{selected ? formatDate(selected) : 'This month'}</h3>
        </div>
        <CalendarDays size={19} />
      </div>
      {events.length ? (
        events.map((ev) => (
          <Link key={ev.id} to={`/studio/events/${ev.id}`} className="calendar-event-row">
            <span style={{ background: ev.accentColor }} />
            <div>
              <strong>{ev.title}</strong>
              <small>
                {formatDate(ev.date)} · {ev.time}
              </small>
            </div>
            <ArrowRight size={16} />
          </Link>
        ))
      ) : (
        <EmptyState
          icon={CalendarDays}
          title="Nothing scheduled"
          description="Select a different day or month to find an event."
        />
      )}
    </aside>
  );
}
