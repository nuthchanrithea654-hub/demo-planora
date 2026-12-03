import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import SectionIntro from '../../../components/ui/SectionIntro';
import TemplateCard from '../../../components/invitation/TemplateCard';
import { templates } from '../../../data/templates';

export default function TemplateShowcase() {
  return (
    <section className="templates-section section-pad" id="templates">
      <div className="container">
        <SectionIntro
          eyebrow="THE CREATIVE STARTING POINT"
          title={
            <>
              An invitation that <em>feels like you.</em>
            </>
          }
          description="Start with a considered design, then make it your own in a few easy steps."
          aside={
            <Link to="/templates" className="text-link section-link">
              Browse all templates <ArrowUpRight size={17} />
            </Link>
          }
        />
        <div className="template-grid">
          {templates.map((template) => (
            <TemplateCard key={template.id} template={template} />
          ))}
        </div>
      </div>
    </section>
  );
}
