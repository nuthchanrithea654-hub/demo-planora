import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import InvitationDesign from './InvitationDesign';

const sampleTitles = {
  petal: 'Amelia & Noah',
  confetti: 'Let’s Celebrate!',
  editorial: 'Design Forward',
  afterdark: 'Late Night Social',
};

// A sample invitation used to preview a template in the gallery and on the homepage.
const sampleEvent = (template) => ({
  title: sampleTitles[template.id] || 'Your special day',
  date: '2027-06-12',
  time: '18:00',
  location: 'Somewhere wonderful',
  description: '',
  templateId: template.id,
});

export default function TemplateCard({ template }) {
  return (
    <Link
      to={`/create?template=${template.id}`}
      className="template-card"
      aria-label={`Customize ${template.name} template`}
    >
      <div className="template-visual">
        <InvitationDesign event={sampleEvent(template)} compact showButton={false} />
      </div>
      <div className="template-meta">
        <div>
          <span className="template-tag">{template.category}</span>
          <h3>{template.name}</h3>
          <p>{template.description}</p>
        </div>
        <span className="template-arrow">
          <ArrowUpRight size={20} />
        </span>
      </div>
    </Link>
  );
}
