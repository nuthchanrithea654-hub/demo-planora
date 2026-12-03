import { CheckSquare } from 'lucide-react';
import EmptyState from '../../../components/ui/EmptyState';
import TaskItem from './TaskItem';

// The checklist across events, with an event filter and completion progress.
export default function TaskBoard({ events, tasks, filter, onFilterChange, onToggle, onRemove }) {
  const complete = tasks.filter((t) => t.done).length;
  const titles = new Map(events.map((e) => [e.id, e.title]));
  return (
    <section className="detail-box tasks-main">
      <div className="detail-section-heading">
        <div>
          <h2>Every detail, handled.</h2>
          <p>
            {complete} of {tasks.length} tasks complete.
          </p>
        </div>
        <select aria-label="Filter tasks by event" value={filter} onChange={(e) => onFilterChange(e.target.value)}>
          <option value="all">All events</option>
          {events.map((e) => (
            <option key={e.id} value={e.id}>
              {e.title}
            </option>
          ))}
        </select>
      </div>
      <div className="task-progress">
        <div style={{ width: `${tasks.length ? (complete / tasks.length) * 100 : 0}%` }} />
      </div>
      {tasks.length ? (
        <ul className="task-list task-list-large">
          {tasks.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              eventTitle={titles.get(task.eventId) || 'Unknown event'}
              onToggle={onToggle}
              onRemove={onRemove}
            />
          ))}
        </ul>
      ) : (
        <EmptyState
          icon={CheckSquare}
          title="Nothing on the list"
          description="Add a task to start planning your next event."
        />
      )}
    </section>
  );
}
