import { Link } from 'react-router-dom';
import { attendance } from '../confirmationCopy';

export default function RsvpReceipt({ receipt }) {
  const { event, name, status, guestCount } = receipt;
  return (
    <div className="rsvp-success">
      <p className="eyebrow">RSVP confirmation</p>
      <h1>{event.title}</h1>
      <p>
        {name} · {attendance[status].label} · Guests: {guestCount}
      </p>
      <p>{attendance[status].message}</p>
      <p>
        {event.date} at {event.time} ({event.timezone || 'Asia/Phnom_Penh'})
      </p>
      <p>{event.location}</p>
      <Link className="btn btn-dark" to={`/invite/${encodeURIComponent(event.slug)}?view=details`}>
        View event details
      </Link>
    </div>
  );
}
