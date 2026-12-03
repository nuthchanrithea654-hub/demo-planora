import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, CalendarDays, Users } from 'lucide-react';
import SignatureStar from '../../../components/ui/SignatureStar';
import CopyLinkButton from '../../../components/ui/CopyLinkButton';
import StatusPill from '../../../components/ui/StatusPill';
import { findTemplate } from '../../../data/templates';
import { formatDate } from '../../../utils/format';

const patternSymbols = { petal: '✿', confetti: <SignatureStar />, editorial: '◒' };

export default function StudioEventCard({ event, attending }) {
  const template = findTemplate(event.templateId);
  const href = `/studio/events/${event.id}`;
  return (
    <article className="studio-event-card">
      <Link
        to={href}
        className={`studio-event-cover cover-theme-${event.templateId}`}
        style={{ background: template.bg, color: template.ink }}
      >
        <span className="studio-cover-symbol">{patternSymbols[template.pattern] ?? '✦'}</span>
        <span>{event.title}</span>
        <span className="studio-cover-arrow">
          <ArrowUpRight size={17} />
        </span>
      </Link>
      <div className="studio-event-content">
        <div className="event-card-topline">
          <StatusPill published={event.published} />
          <span>{event.category}</span>
        </div>
        <Link to={href} className="event-title-link">
          <h3>{event.title}</h3>
        </Link>
        <p>
          <CalendarDays size={15} />
          {formatDate(event.date)}
        </p>
        <p>
          <Users size={15} />
          {attending} attending · {event.capacity} spaces
        </p>
        <div className="studio-event-actions">
          <Link to={href}>
            Manage event <ArrowRight size={15} />
          </Link>
          {event.published && <CopyLinkButton className="copy-mini" url={`/invite/${event.slug}`} />}
        </div>
      </div>
    </article>
  );
}
