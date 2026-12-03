import SignatureStar from '../../components/SignatureStar';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  CirclePlus,
  ClipboardList,
  Plus,
  Search,
  Users,
} from 'lucide-react';
import { CopyLinkButton, EmptyState, SectionIntro, StudioNav } from '../../components/Layout';
import { connected } from '../../services/apiClient';
import { useEvents } from '../../context/EventContext';
import { findTemplate } from '../../data/templates';
import { formatDate } from '../../utils/format';

export default function Studio() {
  const { events, rsvps, tasks, notifications = [], markRead } = useEvents();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const accepted = rsvps.filter((r) => r.status === 'going');
  const guests = accepted.reduce((sum, r) => sum + Number(r.guestCount || 1), 0);
  const finished = tasks.filter((t) => t.done).length;
  const visible = useMemo(
    () =>
      events.filter(
        (e) =>
          `${e.title} ${e.location} ${e.category}`.toLowerCase().includes(query.toLowerCase()) &&
          (filter === 'all' || (filter === 'published' ? e.published : !e.published)),
      ),
    [events, query, filter],
  );
  return (
    <main className="workspace-page">
      <div className="container">
        <div className="workspace-header">
          <div>
            <p className="eyebrow">YOUR CREATIVE SPACE</p>
            <h1>
              Hello, planner{' '}
              <span className="heading-spark">
                <SignatureStar />
              </span>
            </h1>
            <p className="muted">Here's what's happening with your gatherings.</p>
          </div>
          <Link className="btn btn-dark" to="/create">
            <Plus size={18} /> New event
          </Link>
        </div>
        <StudioNav />
        {connected && (
          <section className="detail-box notifications">
            <h2>
              Guest replies{' '}
              <span className="count-pill">
                {notifications.filter((n) => !n.read).length} unread
              </span>
            </h2>
            {notifications.length ? (
              notifications.map((n) => (
                <article className={n.read ? 'notification-read' : ''} key={n.id}>
                  <Link to={`/studio/events/${n.eventId}`}>{n.message}</Link>
                  <button type="button"
                    className="btn btn-outline btn-small"
                    onClick={() => markRead(n.id, !n.read)}
                  >
                    {n.read ? 'Mark unread' : 'Mark read'}
                  </button>
                </article>
              ))
            ) : (
              <p className="muted">Your guests’ responses will appear here.</p>
            )}
          </section>
        )}
        <div className="stat-grid">
          <div className="stat-card">
            <div className="stat-icon stat-peach">
              <CalendarDays size={23} />
            </div>
            <span>Total events</span>
            <strong>{events.length.toString().padStart(2, '0')}</strong>
            <small>Little moments in the making</small>
          </div>
          <div className="stat-card">
            <div className="stat-icon stat-lilac">
              <Users size={23} />
            </div>
            <span>Attending guests</span>
            <strong>{guests}</strong>
            <small>Across all your events</small>
          </div>
          <div className="stat-card">
            <div className="stat-icon stat-green">
              <CheckCircle2 size={23} />
            </div>
            <span>Completed tasks</span>
            <strong>
              {finished}/{tasks.length}
            </strong>
            <small>Every detail counts</small>
          </div>
        </div>
        <div className="workspace-list-heading">
          <div>
            <h2>Your events</h2>
            <p>All your wonderful things, together.</p>
          </div>
          <div className="workspace-list-tools">
            <label className="search-box">
              <Search size={17} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search events"
              />
            </label>
            <select
              aria-label="Event status"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="all">All events</option>
              <option value="published">Published</option>
              <option value="draft">Drafts</option>
            </select>
          </div>
        </div>
        {visible.length ? (
          <div className="studio-event-grid">
            {visible.map((event) => {
              const t = findTemplate(event.templateId);
              const count = rsvps
                .filter((r) => r.eventId === event.id && r.status === 'going')
                .reduce((sum, r) => sum + Number(r.guestCount || 1), 0);
              return (
                <article className="studio-event-card" key={event.id}>
                  <Link
                    to={`/studio/events/${event.id}`}
                    className={`studio-event-cover cover-theme-${event.templateId}`}
                    style={{ background: t.bg, color: t.ink }}
                  >
                    <span className="studio-cover-symbol">
                      {t.pattern === 'petal' ? (
                        '✿'
                      ) : t.pattern === 'confetti' ? (
                        <SignatureStar />
                      ) : t.pattern === 'editorial' ? (
                        '◒'
                      ) : (
                        '✦'
                      )}
                    </span>
                    <span>{event.title}</span>
                    <span className="studio-cover-arrow">
                      <ArrowUpRight size={17} />
                    </span>
                  </Link>
                  <div className="studio-event-content">
                    <div className="event-card-topline">
                      <span
                        className={`status-pill ${event.published ? 'status-published' : 'status-draft'}`}
                      >
                        {event.published ? 'Published' : 'Draft'}
                      </span>
                      <span>{event.category}</span>
                    </div>
                    <Link to={`/studio/events/${event.id}`} className="event-title-link">
                      <h3>{event.title}</h3>
                    </Link>
                    <p>
                      <CalendarDays size={15} />
                      {formatDate(event.date)}
                    </p>
                    <p>
                      <Users size={15} />
                      {count} attending · {event.capacity} spaces
                    </p>
                    <div className="studio-event-actions">
                      <Link to={`/studio/events/${event.id}`}>
                        Manage event <ArrowRight size={15} />
                      </Link>
                      {event.published && (
                        <CopyLinkButton className="copy-mini" url={`/invite/${event.slug}`} />
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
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
