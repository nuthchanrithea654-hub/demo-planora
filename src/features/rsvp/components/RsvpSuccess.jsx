import { CheckCircle2 } from 'lucide-react';
import { attendance } from '../confirmationCopy';

export default function RsvpSuccess({ name, status }) {
  return (
    <div className="rsvp-success">
      <div className="success-circle">
        <CheckCircle2 size={36} />
      </div>
      <p className="eyebrow">RESPONSE RECEIVED</p>
      <h2>Thank you, {name.trim().split(' ')[0]}!</h2>
      <p>
        {attendance[status].label} · {attendance[status].message}
      </p>
    </div>
  );
}
