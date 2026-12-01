// Dates are stored as local "YYYY-MM-DD" strings so they sort correctly
// and never shift because of time zones.

export function toDateKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseDateKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function formatDay(key) {
  return parseDateKey(key).toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function relativeLabel(key) {
  const today = new Date();
  if (key === toDateKey(today)) return 'Today';
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (key === toDateKey(yesterday)) return 'Yesterday';
  return '';
}

// The date key `n` days before today (0 = today).
export function daysAgoKey(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return toDateKey(d);
}

export function formatShort(key, locale) {
  return parseDateKey(key).toLocaleDateString(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
