import { useMemo, useState } from 'react';

const matchesStatus = (event, status) =>
  status === 'all' || (status === 'published' ? event.published : !event.published);

export function useEventFilters(events) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const visible = useMemo(() => {
    const needle = query.toLowerCase();
    return events.filter(
      (event) =>
        `${event.title} ${event.location} ${event.category}`.toLowerCase().includes(needle) &&
        matchesStatus(event, status),
    );
  }, [events, query, status]);
  return { query, setQuery, status, setStatus, visible };
}
