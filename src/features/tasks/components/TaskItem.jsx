import { Check, Trash2 } from 'lucide-react';

// A checklist row shared by the Tasks page and the event checklist. eventTitle is shown when provided.
export default function TaskItem({ task, eventTitle, onToggle, onRemove }) {
  return (
    <li>
      <label className="task-checkbox-label">
        <input type="checkbox" checked={task.done} onChange={() => onToggle(task.id)} />
        <span className={`task-checkbox ${task.done ? 'checked' : ''}`}>
          {task.done && <Check size={13} />}
        </span>
        <span className={task.done ? 'task-done' : ''}>
          {task.title}
          {eventTitle !== undefined && <small>{eventTitle}</small>}
        </span>
      </label>
      <button
        type="button"
        className="icon-button"
        aria-label={`Remove ${task.title}`}
        onClick={() => onRemove(task.id)}
      >
        <Trash2 size={17} />
      </button>
    </li>
  );
}
