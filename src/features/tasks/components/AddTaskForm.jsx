import { useState } from 'react';
import { Plus } from 'lucide-react';

export default function AddTaskForm({ events, onAdd }) {
  const [eventId, setEventId] = useState(events[0]?.id ?? '');
  const [title, setTitle] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    if (!eventId || !title.trim()) return;
    try {
      await onAdd(eventId, title);
      setTitle('');
    } catch (error) {
      window.alert(error.message);
    }
  };
  return (
    <aside className="detail-box tasks-create">
      <h2>Add a new task</h2>
      <p>Capture it now, celebrate it later.</p>
      <form onSubmit={submit}>
        <label className="field">
          Event{' '}
          <select required value={eventId} onChange={(e) => setEventId(e.target.value)}>
            {events.length ? (
              events.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.title}
                </option>
              ))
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
        <button className="btn btn-dark btn-block" disabled={!eventId} type="submit">
          <Plus size={17} /> Add task
        </button>
      </form>
    </aside>
  );
}
