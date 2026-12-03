import { Link } from 'react-router-dom';
import { CirclePlus, ClipboardList, Plus } from 'lucide-react';
import SignatureStar from '../../components/ui/SignatureStar';
import EmptyState from '../../components/ui/EmptyState';
import StudioNav from '../../components/layout/StudioNav';
import WorkspaceHeader from '../../components/layout/WorkspaceHeader';
import { connected } from '../../services/apiClient';
import { useEvents } from '../../context/EventContext';
import { attendingGuests } from '../../utils/rsvps';
import EventListToolbar from './components/EventListToolbar';
import GuestReplies from './components/GuestReplies';
import StudioEventCard from './components/StudioEventCard';
import StudioStats from './components/StudioStats';
import { useEventFilters } from './hooks/useEventFilters';

export default function Studio() {
  const { events, rsvps, tasks, notifications = [], markRead } = useEvents();
  const filters = useEventFilters(events);
  return (
    <main className="workspace-page">
      <div className="container">
        <WorkspaceHeader
          eyebrow="YOUR CREATIVE SPACE"
          title="Hello, planner"
          description="Here's what's happening with your gatherings."
          action={
            <Link className="btn btn-dark" to="/create">
              <Plus size={18} /> New event
            </Link>
          }
        />
        <StudioNav />
        {connected && <GuestReplies notifications={notifications} onToggleRead={markRead} />}
        <StudioStats
          eventCount={events.length}
          guests={attendingGuests(rsvps)}
          tasksDone={tasks.filter((t) => t.done).length}
          taskCount={tasks.length}
        />
        <EventListToolbar
          query={filters.query}
          onQueryChange={filters.setQuery}
          status={filters.status}
          onStatusChange={filters.setStatus}
        />
        {filters.visible.length ? (
          <div className="studio-event-grid">
            {filters.visible.map((event) => (
              <StudioEventCard key={event.id} event={event} attending={attendingGuests(rsvps, event.id)} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={ClipboardList}
            title="No events here yet"
            description="Try a different filter, or create the first beautiful thing on your calendar."
            action={
              <Link className="btn btn-dark" to="/create">
                <CirclePlus size={17} /> Create event
              </Link>
            }
          />
        )}
        {!connected && (
          <div className="workspace-note">
            <span>
              <SignatureStar />
            </span>
            <div>
              <strong>Browser-based demonstration</strong>
              <p>
                Your events and RSVPs are saved locally on this device. A connected MongoDB backend
                will enable real sharing between different devices.
              </p>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
