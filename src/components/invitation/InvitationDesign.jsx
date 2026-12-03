import { ArrowUpRight } from 'lucide-react';
import { findTemplate } from '../../data/templates';
import InvitationCover from './InvitationCover';
import InvitationDetails from './InvitationDetails';
import InvitationHeader from './InvitationHeader';

// One renderer for every invitation surface: builder preview, event detail, template gallery,
// homepage mockup and the published page. The template supplies the palette; the organizer's
// accent color and cover photo override it. Colors are scoped CSS variables, so the global
// light/dark theme never reaches them.
export default function InvitationDesign({
  event,
  compact = false,
  showButton = true,
  showHost = false,
  onRsvp,
  decorative = true,
}) {
  const theme = findTemplate(event.templateId);
  const style = {
    '--invite-bg': theme.bg,
    '--invite-ink': theme.ink,
    '--invite-accent': event.accentColor || theme.accent,
  };
  return (
    <article
      className={`invitation invitation-${theme.pattern} ${compact ? 'invitation-compact' : ''}`}
      style={style}
    >
      <InvitationCover coverImage={event.coverImage} coverStyle={event.coverStyle} decorative={decorative} />
      <div className="invite-content">
        <InvitationHeader kicker={theme.kicker} title={event.title} description={event.description} />
        <InvitationDetails event={event} compact={compact} showHost={showHost} />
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
