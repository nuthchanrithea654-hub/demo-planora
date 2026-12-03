import SignatureStar from '../../components/SignatureStar';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, CheckSquare, Plus, Trash2 } from 'lucide-react';
import { EmptyState, StudioNav } from '../../components/Layout';
import { useEvents } from '../../context/EventContext';

export default function Tasks() {
  const { events, tasks, addTask, toggleTask, removeTask } = useEvents();
  const [eventId, setEventId] = useState('all');
  const [targetEvent, setTargetEvent] = useState(events[0]?.id ?? '');
  const [title, setTitle] = useState('');
  const visible = useMemo(
    () => tasks.filter((t) => eventId === 'all' || t.eventId === eventId),
    [tasks, eventId],
  );
  const complete = visible.filter((t) => t.done).length;
  const submit = async (e) => {
    e.preventDefault();
    if (!targetEvent || !title.trim()) return;
    try {
      await addTask(targetEvent, title);
      setTitle('');
    } catch (error) {
      window.alert(error.message);
    }
  };
  return (
    <main className="workspace-page">
      <div className="container">
        <div className="workspace-header">
          <div>
            <p className="eyebrow">THE LITTLE THINGS ADD UP</p>
            <h1>
              Planning checklist{' '}
              <span className="heading-spark">
                {' '}
                <SignatureStar />
              </span>
            </h1>
            <p className="muted">A calmer way to get everything ready.</p>
          </div>
          <Link className="btn btn-outline" to="/studio">
            Back to studio
          </Link>
        </div>
        <StudioNav />
        <div className="tasks-page-layout">
          <section className="detail-box tasks-main">
            <div className="detail-section-heading">
              <div>
                <h2>Every detail, handled.</h2>
                <p>
                  {complete} of {visible.length} tasks complete.
                </p>
              </div>
              <select
                aria-label="Filter tasks by event"
                value={eventId}
                onChange={(e) => setEventId(e.target.value)}
              >
                <option value="all">All events</option>
                {events.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="task-progress">
              <div
                style={{ width: `${visible.length ? (complete / visible.length) * 100 : 0}%` }}
              />
            </div>
            {visible.length ? (
              <ul className="task-list task-list-large">
                {visible.map((task) => {
                  const e = events.find((ev) => ev.id === task.eventId);
                  return (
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
                        <span className={task.done ? 'task-done' : ''}>
                          {task.title}
                          <small>{e?.title || 'Unknown event'}</small>
                        </span>
                      </label>
                      <button type="button"
                        className="icon-button"
                        aria-label={`Remove ${task.title}`}
                        onClick={() => removeTask(task.id)}
                      >
                        <Trash2 size={17} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyState
                icon={CheckSquare}
                title="Nothing on the list"
                description="Add a task to start planning your next event."
              />
            )}
          </section>
          <aside className="detail-box tasks-create">
            <h2>Add a new task</h2>
            <p>Capture it now, celebrate it later.</p>
            <form onSubmit={submit}>
              <label className="field">
                Event{' '}
                <select
                  required
                  value={targetEvent}
                  onChange={(e) => setTargetEvent(e.target.value)}
                >
                  {events.length ? (
                    <>
                      {events.map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.title}
                        </option>
                      ))}
                    </>
                  ) : (
                    <option value="">Create an event first</option>
                  )}
                </select>
              </label>
              <label className="field">
                What needs to be done?{' '}
                <textarea
                  required
                  rows={3}
                  maxLength={120}
                  placeholder="e.g. Arrange table flowers"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </label>
              <button className="btn btn-dark btn-block" disabled={!targetEvent} type="submit">
                <Plus size={17} /> Add task
              </button>
            </form>
          </aside>
        </div>
      </div>
    </main>
  );
}
