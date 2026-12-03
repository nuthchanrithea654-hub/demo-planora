import { Link } from 'react-router-dom';

export default function GuestReplies({ notifications, onToggleRead }) {
  const unread = notifications.filter((n) => !n.read).length;
  return (
    <section className="detail-box notifications">
      <h2>
        Guest replies <span className="count-pill">{unread} unread</span>
      </h2>
      {notifications.length ? (
        notifications.map((n) => (
          <article className={n.read ? 'notification-read' : ''} key={n.id}>
            <Link to={`/studio/events/${n.eventId}`}>{n.message}</Link>
            <button
              type="button"
              className="btn btn-outline btn-small"
              onClick={() => onToggleRead(n.id, !n.read)}
            >
              {n.read ? 'Mark unread' : 'Mark read'}
            </button>
          </article>
        ))
      ) : (
        <p className="muted">Your guests’ responses will appear here.</p>
      )}
    </section>
  );
}
