import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import StudioNav from '../../components/layout/StudioNav';
import WorkspaceHeader from '../../components/layout/WorkspaceHeader';
import { useEvents } from '../../context/EventContext';
import AddTaskForm from './components/AddTaskForm';
import TaskBoard from './components/TaskBoard';

export default function Tasks() {
  const { events, tasks, addTask, toggleTask, removeTask } = useEvents();
  const [filter, setFilter] = useState('all');
  const visible = useMemo(
    () => tasks.filter((t) => filter === 'all' || t.eventId === filter),
    [tasks, filter],
  );
  return (
    <main className="workspace-page">
      <div className="container">
        <WorkspaceHeader
          eyebrow="THE LITTLE THINGS ADD UP"
          title="Planning checklist"
          description="A calmer way to get everything ready."
          action={
            <Link className="btn btn-outline" to="/studio">
              Back to studio
            </Link>
          }
        />
        <StudioNav />
        <div className="tasks-page-layout">
          <TaskBoard
            events={events}
            tasks={visible}
            filter={filter}
            onFilterChange={setFilter}
            onToggle={toggleTask}
            onRemove={removeTask}
          />
          <AddTaskForm events={events} onAdd={addTask} />
        </div>
      </div>
    </main>
  );
}
