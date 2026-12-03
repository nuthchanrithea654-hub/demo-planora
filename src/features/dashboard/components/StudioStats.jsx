import { CalendarDays, CheckCircle2, Users } from 'lucide-react';

function StatCard({ icon: Icon, tone, label, value, note }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${tone}`}>
        <Icon size={23} />
      </div>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{note}</small>
    </div>
  );
}

export default function StudioStats({ eventCount, guests, tasksDone, taskCount }) {
  return (
    <div className="stat-grid">
      <StatCard
        icon={CalendarDays}
        tone="stat-peach"
        label="Total events"
        value={eventCount.toString().padStart(2, '0')}
        note="Little moments in the making"
      />
      <StatCard icon={Users} tone="stat-lilac" label="Attending guests" value={guests} note="Across all your events" />
      <StatCard
        icon={CheckCircle2}
        tone="stat-green"
        label="Completed tasks"
        value={`${tasksDone}/${taskCount}`}
        note="Every detail counts"
      />
    </div>
  );
}
