import BloomArtwork from './BloomArtwork';
import { CalendarDays, MapPin, ArrowUpRight } from 'lucide-react';
import { findTemplate } from '../data/templates';
import { formatDate, timeLabel } from '../utils/format';

export default function InvitationDesign({
  event,
  compact = false,
  showButton = true,
  showHost = false,
  onRsvp,
  decorative = true,
}) {
  const theme = findTemplate(event.templateId);
  const accent = event.accentColor || theme.accent;
  const style = { '--invite-bg': theme.bg, '--invite-ink': theme.ink, '--invite-accent': accent };
  return (
    <article
      className={`invitation invitation-${theme.pattern} ${compact ? 'invitation-compact' : ''}`}
      style={style}
    >
      <div
        className={`invite-art cover-${event.coverStyle || 'default'}`}
        style={
          event.coverImage
            ? {
                backgroundImage: `linear-gradient(0deg, rgba(12,12,20,.14), rgba(12,12,20,.04)), url(${JSON.stringify(event.coverImage)})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }
            : undefined
        }
        aria-hidden="true"
      >
        {!event.coverImage &&
          decorative &&
          (event.coverStyle === 'soft' ? (
            <BloomArtwork />
          ) : (
            <>
              <i />
              <i />
              <i />
              <i />
              <span className="invite-art-sun" />
            </>
          ))}
      </div>
      <div className="invite-content">
        <p className="invite-kicker">{theme.kicker}</p>
        <h2>{event.title || 'Your beautiful event'}</h2>
        <div className="invite-rule" />
        <p className="invite-description">
          {event.description || 'A wonderful moment, made more memorable together.'}
        </p>
        <div className="invite-detail-row">
          <CalendarDays size={compact ? 14 : 17} />
          <span>
            {formatDate(event.date)} · {timeLabel(event.time)}
            {event.timezone && ` · ${event.timezone}`}
          </span>
        </div>
        <div className="invite-detail-row">
          <MapPin size={compact ? 14 : 17} />
          <span>{event.location || 'Your favorite place'}</span>
        </div>
        {showHost && event.host && <p>Hosted by {event.host}</p>}
        {showButton && (
          <button type="button" className="invite-button" onClick={onRsvp}>
            Kindly RSVP <ArrowUpRight size={16} />
          </button>
        )}
        <p className="invite-signoff">{theme.detail}</p>
      </div>
    </article>
  );
}
