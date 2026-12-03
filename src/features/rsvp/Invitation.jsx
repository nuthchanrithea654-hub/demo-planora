import { useRef } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import InvitationDesign from '../../components/invitation/InvitationDesign';
import { useEvents } from '../../context/EventContext';
import { connected } from '../../services/apiClient';
import { usePublicEvent } from '../../hooks/usePublicEvent';
import { PageLoader, ErrorState } from '../../components/feedback/Feedback';
import InvitationUnavailable from './components/InvitationUnavailable';
import RsvpForm from './components/RsvpForm';
import RsvpSuccess from './components/RsvpSuccess';
import { useRsvpForm } from './hooks/useRsvpForm';

export default function Invitation() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const detailsOnly = params.get('view') === 'details';
  const { events, rsvps, submitRsvp } = useEvents();
  const remote = usePublicEvent(slug);
  const event = connected ? remote.event : events.find((e) => e.slug === slug && e.published);
  const rsvp = useRsvpForm(event, rsvps, submitRsvp);
  const formRef = useRef(null);
  if (remote.loading) return <PageLoader />;
  if (remote.error) return <ErrorState message={remote.error} onRetry={remote.retry} />;
  if (!event) return <InvitationUnavailable />;
  return (
    <main className="public-invitation">
      <div className={detailsOnly ? 'container invitation-details-layout' : 'container invitation-layout'}>
        <div className="invitation-main">
          <div className="invite-page-overline">
            <Sparkles size={17} /> A LITTLE SOMETHING SPECIAL, MADE WITH PLANORA
          </div>
          <InvitationDesign
            event={event}
            showButton={!detailsOnly && !rsvp.finished}
            showHost={detailsOnly}
            onRsvp={() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          />
          <p className="public-attribution">
            Created with <Link to="/">Planora</Link>
          </p>
        </div>
        {!detailsOnly && (
          <div className="rsvp-area" ref={formRef}>
            {rsvp.finished ? (
              <RsvpSuccess name={rsvp.values.name} status={rsvp.finished} />
            ) : (
              <RsvpForm
                settings={event.rsvpSettings}
                values={rsvp.values}
                change={rsvp.change}
                submit={rsvp.submit}
                busy={rsvp.busy}
                error={rsvp.error}
                remaining={rsvp.remaining}
                full={rsvp.full}
              />
            )}
          </div>
        )}
      </div>
    </main>
  );
}
