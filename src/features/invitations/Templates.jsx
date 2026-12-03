import SectionIntro from '../../components/ui/SectionIntro';
import TemplateFilters from './components/TemplateFilters';
import TemplateGallery from './components/TemplateGallery';
import { templateCategories, useTemplateFilters } from './hooks/useTemplateFilters';

export default function Templates() {
  const filters = useTemplateFilters();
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
        <TemplateFilters
          categories={templateCategories}
          category={filters.category}
          onCategoryChange={filters.setCategory}
          query={filters.query}
          onQueryChange={filters.setQuery}
        />
        <TemplateGallery templates={filters.visible} />
        <p className="template-footnote">
          Every design comes with a customizable event page, a guest-friendly RSVP form, and an
          organizer workspace.
        </p>
      </div>
    </main>
  );
}
