import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import StudioNav from '../../components/layout/StudioNav';
import WorkspaceHeader from '../../components/layout/WorkspaceHeader';
import { useEvents } from '../../context/EventContext';
import CalendarAgenda from './components/CalendarAgenda';
import CalendarMonth from './components/CalendarMonth';
import { useCalendarMonth } from './hooks/useCalendarMonth';

export default function Calendar() {
  const { events } = useEvents();
  const calendar = useCalendarMonth(events);
  return (
    <main className="workspace-page">
      <div className="container">
        <WorkspaceHeader
          eyebrow="ALL THE IMPORTANT DATES"
          title="Your calendar"
          description="Keep a little room for everything wonderful."
          action={
            <Link className="btn btn-dark" to="/create">
              <Plus size={17} /> New event
            </Link>
          }
        />
        <StudioNav />
        <div className="calendar-layout">
          <CalendarMonth calendar={calendar} />
          <CalendarAgenda selected={calendar.selected} events={calendar.agenda} />
        </div>
      </div>
    </main>
  );
}
