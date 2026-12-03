import { ArrowLeft, ArrowRight } from 'lucide-react';

const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const monthTitle = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' });

function CalendarDay({ cell, events, selected, onSelect }) {
  const classes = ['calendar-day', !cell.inMonth && 'is-outside', events.length && 'has-event', selected && 'is-selected'];
  return (
    <button
      type="button"
      disabled={!cell.inMonth}
      onClick={() => onSelect(cell.date)}
      className={classes.map((c) => c || '').join(' ')}
    >
      <span>{cell.inMonth ? cell.day : ''}</span>
      {events.length > 0 && (
        <div className="calendar-day-events">
          {events.slice(0, 2).map((ev) => (
            <small key={ev.id} style={{ '--dot-color': ev.accentColor }}>
              {ev.title}
            </small>
          ))}
          {events.length > 2 && <small>+{events.length - 2} more</small>}
        </div>
      )}
    </button>
  );
}

export default function CalendarMonth({ calendar }) {
  const { month, days, monthEvents, selected, toggleDay, previous, next, today } = calendar;
  return (
    <section className="calendar-card">
      <div className="calendar-heading">
        <h2>{monthTitle.format(month)}</h2>
        <div className="calendar-controls">
          <button type="button" aria-label="Previous month" onClick={previous}>
            <ArrowLeft size={18} />
          </button>
          <button type="button" onClick={today}>
            Today
          </button>
          <button type="button" aria-label="Next month" onClick={next}>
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
        {days.map((cell) => (
          <CalendarDay
            key={cell.day}
            cell={cell}
            events={monthEvents.filter((e) => e.date === cell.date)}
            selected={selected === cell.date}
            onSelect={toggleDay}
          />
        ))}
      </div>
    </section>
  );
}
