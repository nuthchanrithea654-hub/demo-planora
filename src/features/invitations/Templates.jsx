import { useMemo, useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import TemplateCard from '../../components/TemplateCard';
import { templates } from '../../data/templates';
import { SectionIntro } from '../../components/Layout';

const categories = ['All', 'Wedding', 'Birthday', 'Professional', 'Social'];
export default function Templates() {
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const filtered = useMemo(
    () =>
      templates.filter(
        (t) =>
          (category === 'All' || t.category === category) &&
          `${t.name} ${t.category} ${t.description}`.toLowerCase().includes(query.toLowerCase()),
      ),
    [category, query],
  );
  return (
    <main className="subpage">
      <div className="container">
        <SectionIntro
          headingAs="h1"
          eyebrow="TEMPLATE COLLECTION"
          title={
            <>
              Find your kind of <em>beautiful.</em>
            </>
          }
          description="Four thoughtfully crafted starting points. Make the details your own."
        />
        <div className="template-toolbar">
          <div className="category-chips" aria-label="Filter templates">
            {categories.map((c) => (
              <button type="button"
                key={c}
                onClick={() => setCategory(c)}
                className={`chip ${category === c ? 'chip-active' : ''}`}
              >
                {c}
              </button>
            ))}
          </div>
          <label className="search-box">
            <Search size={18} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find a template..."
              aria-label="Find a template"
            />
          </label>
        </div>
        {filtered.length ? (
          <div className="template-grid template-grid-large">
            {filtered.map((t) => (
              <TemplateCard key={t.id} template={t} />
            ))}
          </div>
        ) : (
          <div className="empty-filter">
            <SlidersHorizontal size={28} />
            <p>No templates match your search. Try a different category.</p>
          </div>
        )}
        <p className="template-footnote">
          Every design comes with a customizable event page, a guest-friendly RSVP form, and an
          organizer workspace.
        </p>
      </div>
    </main>
  );
}
