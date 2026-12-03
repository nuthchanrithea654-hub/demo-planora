import { Link, useNavigate, useParams } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import EmptyState from '../../../components/ui/EmptyState';
import StudioNav from '../../../components/layout/StudioNav';
import { useEvents } from '../../../context/EventContext';
import { attendingGuests } from '../../../utils/rsvps';
import EventChecklist from '../components/detail/EventChecklist';
import EventDetailHeader from '../components/detail/EventDetailHeader';
import EventSummary from '../components/detail/EventSummary';
import GuestResponses from '../components/detail/GuestResponses';
import InvitationSidePreview from '../components/detail/InvitationSidePreview';

function EventNotFound() {
  return (
    <main className="subpage">
      <EmptyState
        title="We couldn't find that event"
        description="It may have been deleted, or the link has changed."
        action={
          <Link className="btn btn-dark" to="/studio">
            Back to your studio
          </Link>
        }
      />
    </main>
  );
}

export default function EventDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { events, rsvps, tasks, deleteEvent, addTask, toggleTask, removeTask } = useEvents();
  const event = events.find((e) => e.id === id);
  if (!event) return <EventNotFound />;
  const responses = rsvps.filter((r) => r.eventId === id);
  const deleteCurrent = async () => {
    if (!window.confirm(`Delete “${event.title}” and its responses? This cannot be undone.`)) return;
    try {
      await deleteEvent(event.id);
      navigate('/studio');
    } catch (error) {
      window.alert(error.message);
    }
  };
  return (
    <main className="workspace-page detail-page">
      <div className="container">
        <EventDetailHeader event={event} />
        <StudioNav />
        <div className="detail-layout">
          <div className="detail-main">
            <EventSummary
              event={event}
              attending={attendingGuests(responses)}
              declined={responses.filter((r) => r.status === 'declined').length}
            />
            <GuestResponses responses={responses} />
            <EventChecklist
              tasks={tasks.filter((t) => t.eventId === id)}
              onAdd={(title) => addTask(id, title)}
              onToggle={toggleTask}
              onRemove={removeTask}
            />
            <button type="button" className="danger-link" onClick={deleteCurrent}>
              <Trash2 size={15} /> Delete this event
            </button>
          </div>
          <InvitationSidePreview event={event} />
        </div>
      </div>
    </main>
  );
}
