export const TYPES = {
  feature: {
    label: 'Feature',
    plural: 'Features',
    placeholder: 'e.g. Added CSV export to the reports page',
  },
  bug: {
    label: 'Bug fix',
    plural: 'Bugs fixed',
    placeholder: 'e.g. Fixed login redirect loop on Safari',
  },
  rnd: {
    label: 'R&D',
    plural: 'R&D',
    placeholder: 'e.g. Compared WebSocket libraries for live updates',
  },
};

export const TYPE_KEYS = Object.keys(TYPES);

export function countByType(list) {
  const counts = Object.fromEntries(TYPE_KEYS.map((k) => [k, 0]));
  for (const e of list) {
    if (Object.hasOwn(counts, e.type)) counts[e.type]++;
  }
  return counts;
}

// Same order as the timeline: by type, then the order they were logged.
export const byTypeThenTime = (a, b) =>
  TYPE_KEYS.indexOf(a.type) - TYPE_KEYS.indexOf(b.type) || (a.createdAt ?? 0) - (b.createdAt ?? 0);

// Newest day first, then type order within a day.
export const byDateThenType = (a, b) => b.date.localeCompare(a.date) || byTypeThenTime(a, b);

// Periods offered by the Download menu. Each one ends today and includes today.
export const PERIODS = [
  { key: '7d', days: 7, short: '7 days', label: 'Last 7 days' },
  { key: '30d', days: 30, short: '30 days', label: 'Last 30 days' },
  { key: '90d', days: 90, short: '90 days', label: 'Last 90 days' },
  { key: '1y', days: 365, short: '1 year', label: 'Last 12 months' },
];
