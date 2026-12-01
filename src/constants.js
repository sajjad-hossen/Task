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
