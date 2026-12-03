import SignatureStar from '../../components/SignatureStar';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CalendarDays, Plus } from 'lucide-react';
import { EmptyState, StudioNav } from '../../components/Layout';
import { useEvents } from '../../context/EventContext';
import { formatDate } from '../../utils/format';

const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export default function Calendar() {
  const { events } = useEvents();
  const firstEvent = events.find((e) => e.date);
  const initial = firstEvent ? new Date(`${firstEvent.date}T12:00:00`) : new Date();
  const [month, setMonth] = useState(new Date(initial.getFullYear(), initial.getMonth(), 1));
  const [selected, setSelected] = useState('');
  const year = month.getFullYear(),
    m = month.getMonth();
  const count = new Date(year, m + 1, 0).getDate();
  const offset = new Date(year, m, 1).getDay();
  const days = Array.from(
    { length: Math.ceil((offset + count) / 7) * 7 },
    (_, i) => i - offset + 1,
  );
  const monthEvents = useMemo(
    () => events.filter((e) => e.date?.startsWith(`${year}-${String(m + 1).padStart(2, '0')}-`)),
    [events, year, m],
  );
  const items = selected ? monthEvents.filter((e) => e.date === selected) : monthEvents;
  const goMonth = (n) => {
    setMonth(new Date(year, m + n, 1));
    setSelected('');
  };
  return (
    <main className="workspace-page">
      <div className="container">
        <div className="workspace-header">
          <div>
            <p className="eyebrow">ALL THE IMPORTANT DATES</p>
            <h1>
              Your calendar{' '}
              <span className="heading-spark">
                {' '}
                <SignatureStar />
              </span>
            </h1>
            <p className="muted">Keep a little room for everything wonderful.</p>
          </div>
          <Link className="btn btn-dark" to="/create">
            <Plus size={17} /> New event
          </Link>
        </div>
        <StudioNav />
        <div className="calendar-layout">
          <section className="calendar-card">
            <div className="calendar-heading">
              <h2>
                {new Intl.DateTimeFormat('en', {
                  month: 'long',
                  year: 'numeric',
                }).format(month)}
              </h2>
              <div className="calendar-controls">
                <button type="button" aria-label="Previous month" onClick={() => goMonth(-1)}>
                  <ArrowLeft size={18} />
                </button>
                <button type="button"
                  onClick={() => {
                    const d = new Date();
                    setMonth(new Date(d.getFullYear(), d.getMonth(), 1));
                    setSelected('');
                  }}
                >
                  Today
                </button>
                <button type="button" aria-label="Next month" onClick={() => goMonth(1)}>
                  <ArrowRight size={18} />
                </button>
              </div>
            </div>
            <div className="calendar-grid" role="grid" aria-label="Event calendar">
              {weekdays.map((day) => (
                <div className="calendar-weekday" key={day}>
                  {day}
                </div>
              ))}
              {days.map((day, i) => {
                const valid = day > 0 && day <= count;
                const date = valid
                  ? `${year}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
                  : '';
                const onDate = monthEvents.filter((e) => e.date === date);
                return (
                  <button type="button"
                    key={i}
                    disabled={!valid}
                    onClick={() => setSelected(selected === date ? '' : date)}
                    className={`calendar-day ${!valid ? 'is-outside' : ''} ${onDate.length ? 'has-event' : ''} ${selected === date ? 'is-selected' : ''}`}
                  >
                    <span>{valid ? day : ''}</span>
                    {onDate.length > 0 && (
                      <div className="calendar-day-events">
                        {onDate.slice(0, 2).map((ev) => (
                          <small key={ev.id} style={{ '--dot-color': ev.accentColor }}>
                            {ev.title}
                          </small>
                        ))}
                        {onDate.length > 2 && <small>+{onDate.length - 2} more</small>}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
          <aside className="calendar-side">
            <div className="calendar-side-heading">
              <div>
                <p className="eyebrow">IN YOUR PLANNER</p>
                <h3>{selected ? formatDate(selected) : 'This month'}</h3>
              </div>
              <CalendarDays size={19} />
            </div>
            {items.length ? (
              items.map((ev) => (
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
        </div>
      </div>
    </main>
  );
}
