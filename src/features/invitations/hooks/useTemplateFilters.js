import { useMemo, useState } from 'react';
import { templates } from '../../../data/templates';

export const templateCategories = ['All', 'Wedding', 'Birthday', 'Professional', 'Social'];

export function useTemplateFilters() {
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const visible = useMemo(() => {
    const needle = query.toLowerCase();
    return templates.filter(
      (t) =>
        (category === 'All' || t.category === category) &&
        `${t.name} ${t.category} ${t.description}`.toLowerCase().includes(needle),
    );
  }, [category, query]);
  return { category, setCategory, query, setQuery, visible };
}
