import { SlidersHorizontal } from 'lucide-react';
import TemplateCard from '../../../components/invitation/TemplateCard';

export default function TemplateGallery({ templates }) {
  if (!templates.length)
    return (
      <div className="empty-filter">
        <SlidersHorizontal size={28} />
        <p>No templates match your search. Try a different category.</p>
      </div>
    );
  return (
    <div className="template-grid template-grid-large">
      {templates.map((t) => (
        <TemplateCard key={t.id} template={t} />
      ))}
    </div>
  );
}
