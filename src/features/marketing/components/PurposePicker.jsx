import { useState } from 'react';
import { ArrowUpRight, CalendarCheck2, HeartHandshake, Sparkles, Users } from 'lucide-react';

const purposes = [
  {
    title: 'A personal celebration',
    sub: 'Weddings, birthdays & dinners',
    icon: HeartHandshake,
    copy: 'Beautiful invitations, thoughtful RSVPs, and all your favorite people in one place.',
  },
  {
    title: 'A community gathering',
    sub: 'Socials, meetups & game nights',
    icon: Users,
    copy: 'Turn a simple idea into a well-organized gathering worth showing up for.',
  },
  {
    title: 'A professional event',
    sub: 'Talks, workshops & more',
    icon: CalendarCheck2,
    copy: 'Keep schedules, guests, and preparations clear from first invite to final thank-you.',
  },
];

export default function PurposePicker() {
  const [selected, setSelected] = useState(0);
  return (
    <div className="container purpose-panel">
      <div className="purpose-label">WHAT ARE WE CELEBRATING?</div>
      <div className="purpose-grid">
        {purposes.map(({ title, sub, icon: Icon }, i) => (
          <button
            key={title}
            type="button"
            onClick={() => setSelected(i)}
            className={`purpose-card ${selected === i ? 'is-selected' : ''}`}
          >
            <Icon size={19} />
            <span>
              <strong>{title}</strong>
              <small>{sub}</small>
            </span>
            <ArrowUpRight size={17} className="purpose-arrow" />
          </button>
        ))}
      </div>
      <p className="purpose-summary">
        <Sparkles size={16} />
        {purposes[selected].copy}
      </p>
    </div>
  );
}
