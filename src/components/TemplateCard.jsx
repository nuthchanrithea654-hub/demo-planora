import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import InvitationDesign from './InvitationDesign';
import { templates } from '../data/templates';

export default function TemplateCard({ template, index }) {
  const demo = {
    title:
      ['Amelia & Noah', 'Let’s Celebrate!', 'Design Forward', 'Late Night Social'][
        templates.findIndex((t) => t.id === template.id)
      ] || 'Your special day',
    date: '2027-06-12',
    time: '18:00',
    location: 'Somewhere wonderful',
    description: '',
    templateId: template.id,
  };
  return (
    <Link
      to={`/create?template=${template.id}`}
      className="template-card"
      aria-label={`Customize ${template.name} template`}
    >
      <div className="template-visual">
        <InvitationDesign event={demo} compact showButton={false} />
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
