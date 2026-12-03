import { useState } from 'react';
import { Plus } from 'lucide-react';
import TaskItem from '../../../tasks/components/TaskItem';

export default function EventChecklist({ tasks, onAdd, onToggle, onRemove }) {
  const [title, setTitle] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      await onAdd(title);
      setTitle('');
    } catch (error) {
      window.alert(error.message);
    }
  };
  return (
    <section className="detail-box">
      <div className="detail-section-heading">
        <div>
          <h2>Event checklist</h2>
          <p>Small steps make lovely moments.</p>
        </div>
        <span className="count-pill">
          {tasks.filter((t) => t.done).length}/{tasks.length} done
        </span>
      </div>
      <form className="add-task-form" onSubmit={submit}>
        <input
          aria-label="New task"
          placeholder="Add something to take care of..."
          maxLength={120}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <button className="btn btn-dark btn-small" type="submit">
          <Plus size={16} /> Add
        </button>
      </form>
      {tasks.length ? (
        <ul className="task-list">
          {tasks.map((task) => (
            <TaskItem key={task.id} task={task} onToggle={onToggle} onRemove={onRemove} />
          ))}
        </ul>
      ) : (
        <p className="muted task-none">No tasks yet. Add your first to-do above.</p>
      )}
    </section>
  );
}
