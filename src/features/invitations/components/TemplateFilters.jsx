import { Search } from 'lucide-react';

export default function TemplateFilters({ categories, category, onCategoryChange, query, onQueryChange }) {
  return (
    <div className="template-toolbar">
      <div className="category-chips" aria-label="Filter templates">
        {categories.map((c) => (
          <button
            type="button"
            key={c}
            onClick={() => onCategoryChange(c)}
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
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Find a template..."
          aria-label="Find a template"
        />
      </label>
    </div>
  );
}
