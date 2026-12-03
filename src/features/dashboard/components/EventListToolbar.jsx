import { Search } from 'lucide-react';

export default function EventListToolbar({ query, onQueryChange, status, onStatusChange }) {
  return (
    <div className="workspace-list-heading">
      <div>
        <h2>Your events</h2>
        <p>All your wonderful things, together.</p>
      </div>
      <div className="workspace-list-tools">
        <label className="search-box">
          <Search size={17} />
          <input
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search events"
          />
        </label>
        <select aria-label="Event status" value={status} onChange={(e) => onStatusChange(e.target.value)}>
          <option value="all">All events</option>
          <option value="published">Published</option>
          <option value="draft">Drafts</option>
        </select>
      </div>
    </div>
  );
}
