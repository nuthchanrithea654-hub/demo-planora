import { useMemo, useState } from 'react';

const pad = (value) => String(value).padStart(2, '0');
const firstOfMonth = (date) => new Date(date.getFullYear(), date.getMonth(), 1);

// Month navigation, grid cells and day selection. Opens on the month of the first dated event.
export function useCalendarMonth(events) {
  const [month, setMonth] = useState(() => {
    const first = events.find((e) => e.date);
    return firstOfMonth(first ? new Date(`${first.date}T12:00:00`) : new Date());
  });
  const [selected, setSelected] = useState('');
  const year = month.getFullYear();
  const index = month.getMonth();
  const prefix = `${year}-${pad(index + 1)}-`;
  const length = new Date(year, index + 1, 0).getDate();
  const offset = new Date(year, index, 1).getDay();
  // Whole weeks; padding cells are numbered outside 1..length and render empty.
  const days = Array.from({ length: Math.ceil((offset + length) / 7) * 7 }, (_, i) => {
    const day = i - offset + 1;
    const inMonth = day > 0 && day <= length;
    return { day, inMonth, date: inMonth ? prefix + pad(day) : '' };
  });
  const monthEvents = useMemo(() => events.filter((e) => e.date?.startsWith(prefix)), [events, prefix]);
  const showMonth = (date) => {
    setMonth(firstOfMonth(date));
    setSelected('');
  };
  return {
    month,
    days,
    monthEvents,
    agenda: selected ? monthEvents.filter((e) => e.date === selected) : monthEvents,
    selected,
    toggleDay: (date) => setSelected((current) => (current === date ? '' : date)),
    previous: () => showMonth(new Date(year, index - 1, 1)),
    next: () => showMonth(new Date(year, index + 1, 1)),
    today: () => showMonth(new Date()),
  };
}
