import { CalendarHeart } from 'lucide-react';

export default function EmptyState({ icon, title, description, action }) {
  const Icon = icon ?? CalendarHeart;
  return (
    <div className="empty-state">
      <div className="empty-icon">
        <Icon size={28} />
      </div>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}
