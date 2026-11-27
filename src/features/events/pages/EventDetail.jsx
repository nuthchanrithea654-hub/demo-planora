import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  Check,
  CirclePlus,
  Clock3,
  Copy,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { CopyLinkButton, EmptyState, StudioNav } from '../../../components/Layout';
import InvitationDesign from '../../../components/InvitationDesign';
import { useEvents } from '../../../context/EventContext';
import { formatDate, timeLabel } from '../../../utils/format';

export default function EventDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { events, rsvps, tasks, deleteEvent, addTask, toggleTask, removeTask } = useEvents();
  const [taskTitle, setTaskTitle] = useState('');
  const [showAll, setShowAll] = useState(false);
  const event = events.find((e) => e.id === id);
  if (!event)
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
  const eventRsvps = rsvps.filter((r) => r.eventId === id);
  const peopleGoing = eventRsvps
    .filter((r) => r.status === 'going')
    .reduce((sum, r) => sum + Number(r.guestCount || 1), 0);
  const eventTasks = tasks.filter((t) => t.eventId === id);
  const deleteCurrent = async () => {
    if (window.confirm(`Delete “${event.title}” and its responses? This cannot be undone.`)) {
      try {
        await deleteEvent(event.id);
        navigate('/studio');
      } catch (error) {
        window.alert(error.message);
      }
    }
  };
  const addNewTask = async (e) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    try {
      await addTask(id, taskTitle);
      setTaskTitle('');
    } catch (error) {
      window.alert(error.message);
    }
  };
  return (
    <main className="workspace-page detail-page">
      <div className="container">
        <Link to="/studio" className="back-link">
          <ArrowLeft size={17} /> Back to studio
        </Link>
        <div className="detail-heading">
          <div>
            <p className="eyebrow">EVENT OVERVIEW</p>
            <h1>{event.title}</h1>
            <div className="detail-tags">
              <span
                className={`status-pill ${event.published ? 'status-published' : 'status-draft'}`}
              >
                {event.published ? 'Published' : 'Draft'}
              </span>
              <span>{event.category}</span>
            </div>
          </div>
          <div className="detail-actions">
            <Link className="btn btn-outline" to={`/studio/events/${event.id}/edit`}>
              <Pencil size={16} /> Edit event
            </Link>
            {event.published && (
              <CopyLinkButton className="btn btn-dark" url={`/invite/${event.slug}`} />
            )}
          </div>
        </div>
        <StudioNav />
        <div className="detail-layout">
          <div className="detail-main">
            <div className="detail-info-card">
              <div>
                <CalendarDays size={18} />
                <span>{formatDate(event.date)}</span>
              </div>
              <div>
                <Clock3 size={18} />
                <span>{timeLabel(event.time)}</span>
              </div>
              <div>
                <MapPin size={18} />
                <span>{event.location}</span>
              </div>
            </div>
            <div className="detail-mini-stats">
              <div>
                <strong>{peopleGoing}</strong>
                <span>Attending</span>
              </div>
              <div>
                <strong>{eventRsvps.filter((r) => r.status === 'declined').length}</strong>
                <span>Declined</span>
              </div>
              <div>
                <strong>{Math.max(0, Number(event.capacity) - peopleGoing)}</strong>
                <span>Spots left</span>
              </div>
            </div>
            <section className="detail-box">
              <div className="detail-section-heading">
                <div>
                  <h2>Guest responses</h2>
                  <p>Know who's joining the celebration.</p>
                </div>
                <span className="count-pill">{eventRsvps.length} replies</span>
              </div>
              {eventRsvps.length ? (
                <div className="guest-table-wrap">
                  <table className="guest-table">
                    <thead>
                      <tr>
                        <th>Guest</th>
                        <th>Status</th>
                        <th>People</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(showAll ? eventRsvps : eventRsvps.slice(0, 5)).map((r) => (
                        <tr key={r.id}>
                          <td>
                            <div className="guest-person">
                              <span className="guest-avatar">
                                {r.name.slice(0, 1).toUpperCase()}
                              </span>
                              <div>
                                <strong>{r.name}</strong>
                                <small>{r.email}</small>
                              </div>
                            </div>
                          </td>
                          <td>
                            <span
                              className={`guest-status ${r.status === 'going' ? 'is-going' : 'is-declined'}`}
                            >
                              {r.status === 'going'
                                ? 'Attending'
                                : r.status === 'maybe'
                                  ? 'Maybe'
                                  : 'Not attending'}
                            </span>
                          </td>
                          <td>{r.status === 'going' ? Number(r.guestCount || 1) : 0}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {eventRsvps.length > 5 && (
                    <button
                      type="button"
                      className="show-more"
                      onClick={() => setShowAll(!showAll)}
                    >
                      {showAll ? 'Show less' : 'View all responses'}
                    </button>
                  )}
                </div>
              ) : (
                <EmptyState
                  icon={Users}
                  title="No guests just yet"
                  description="Guest responses will appear here after someone fills in the RSVP form."
                />
              )}
            </section>
            <section className="detail-box">
              <div className="detail-section-heading">
                <div>
                  <h2>Event checklist</h2>
                  <p>Small steps make lovely moments.</p>
                </div>
                <span className="count-pill">
                  {eventTasks.filter((t) => t.done).length}/{eventTasks.length} done
                </span>
              </div>
              <form className="add-task-form" onSubmit={addNewTask}>
                <input
                  aria-label="New task"
                  placeholder="Add something to take care of..."
                  maxLength={120}
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                />
                <button className="btn btn-dark btn-small" type="submit">
                  <Plus size={16} /> Add
                </button>
              </form>
              {eventTasks.length ? (
                <ul className="task-list">
                  {eventTasks.map((task) => (
                    <li key={task.id}>
                      <label className="task-checkbox-label">
                        <input
                          type="checkbox"
                          checked={task.done}
                          onChange={() => toggleTask(task.id)}
                        />
                        <span className={`task-checkbox ${task.done ? 'checked' : ''}`}>
                          {task.done && <Check size={13} />}
                        </span>
                        <span className={task.done ? 'task-done' : ''}>{task.title}</span>
                      </label>
                      <button
                        type="button"
                        className="icon-button"
                        aria-label={`Remove ${task.title}`}
                        onClick={() => removeTask(task.id)}
                      >
                        <Trash2 size={17} />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted task-none">No tasks yet. Add your first to-do above.</p>
              )}
            </section>
            <button type="button" className="danger-link" onClick={deleteCurrent}>
              <Trash2 size={15} /> Delete this event
            </button>
          </div>
          <aside className="detail-side">
            <div className="detail-preview-title">
              Your invitation <span>LIVE PREVIEW</span>
            </div>
            <InvitationDesign event={event} compact showButton={false} />
            {event.published && (
              <Link className="view-public-link" to={`/invite/${event.slug}`}>
                Open guest invitation <ArrowLeft className="rotate-arrow" size={16} />
              </Link>
            )}
            {!event.published && (
              <p className="draft-note">
                This event is currently a draft. Publish it from the editor before sharing.
              </p>
            )}
          </aside>
        </div>
      </div>
    </main>
  );
}
