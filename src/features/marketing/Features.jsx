import { Link } from 'react-router-dom';
import {
  Bell,
  CalendarDays,
  CheckSquare,
  LayoutTemplate,
  Paintbrush,
  Users,
  Heart,
} from 'lucide-react';
import { SectionIntro } from '../../components/Layout';
const features = [
  [
    LayoutTemplate,
    'A beautiful starting point',
    'Four original invitation styles, from quiet elegance to a night worth dressing up for.',
  ],
  [
    Paintbrush,
    'Make every detail yours',
    'Personalize colors, cover artwork, dates, location, and RSVP questions with a live preview.',
  ],
  [
    Heart,
    'A warm welcome for every guest',
    'Guests open your invitation and respond without creating an account.',
  ],
  [
    Users,
    'Know who’s coming',
    'Keep replies, plus-ones, dietary notes, and guest messages together in your studio.',
  ],
  [
    CalendarDays,
    'See the bigger picture',
    'A clear calendar brings your upcoming gatherings into focus.',
  ],
  [
    CheckSquare,
    'Small steps, beautifully handled',
    'Capture the venue booking, the final playlist, and everything in between.',
  ],
  [
    Bell,
    'Stay close to the replies',
    'Connected accounts receive persistent RSVP notifications in their organizer workspace.',
  ],
];
export default function Features() {
  return (
    <main className="subpage">
      <div className="container">
        <SectionIntro
          headingAs="h1"
          eyebrow="MADE FOR YOUR MOMENTS"
          title={
            <>
              A little less juggling.
              <br />
              <em>A lot more joy.</em>
            </>
          }
          description="From the first idea to the final guest reply, Planora gives every gathering a thoughtful home."
        />
        <div className="feature-grid">
          {features.map(([Icon, title, copy]) => (
            <article className="feature-box" key={title}>
              <div className="feature-icon">
                <Icon />
              </div>
              <h3>{title}</h3>
              <p>{copy}</p>
            </article>
          ))}
        </div>
        <div className="features-cta">
          <h2>What will you bring people together for?</h2>
          <Link to="/templates" className="btn btn-dark">
            Find your invitation
          </Link>
        </div>
      </div>
    </main>
  );
}
