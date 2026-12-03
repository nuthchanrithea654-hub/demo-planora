const defaultDateFormat = { month: 'short', day: 'numeric', year: 'numeric' };
export const formatDate = (date, options = defaultDateFormat) => {
  if (!date) return 'Date TBD';
  const parts = String(date).split('-').map(Number);
  if (parts.length === 3 && parts.every(Number.isFinite)) {
    return new Intl.DateTimeFormat('en', options).format(
      new Date(parts[0], parts[1] - 1, parts[2]),
    );
  }
  return String(date);
};

export const timeLabel = (value) => {
  if (!value) return 'Time TBD';
  const [hours, minutes] = value.split(':').map(Number);
  if (!Number.isFinite(hours)) return value;
  return `${hours % 12 || 12}:${String(minutes ?? 0).padStart(2, '0')} ${hours >= 12 ? 'PM' : 'AM'}`;
};

export const slugify = (input) =>
  String(input || 'event')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48) || 'event';

export const randomId = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
