import { TYPES, TYPE_KEYS } from '../constants.js';

export default function Filters({ filters, onChange, onReset, isActive }) {
  const set = (key, value) => onChange({ ...filters, [key]: value });

  return (
    <div className="filters">
      <input
        type="search"
        className="search"
        placeholder="Search entries…"
        value={filters.q}
        onChange={(e) => set('q', e.target.value)}
      />

      <div className="chips" role="group" aria-label="Filter by type">
        <button
          type="button"
          className={`chip chip-all${filters.type === 'all' ? ' active' : ''}`}
          onClick={() => set('type', 'all')}
        >
          All
        </button>
        {TYPE_KEYS.map((k) => (
          <button
            key={k}
            type="button"
            className={`chip type-${k}${filters.type === k ? ' active' : ''}`}
            onClick={() => set('type', k)}
          >
            <span className="dot" />
            {TYPES[k].label}
          </button>
        ))}
      </div>

      <div className="range">
        <label>
          From
          <input type="date" value={filters.from} max={filters.to || undefined} onChange={(e) => set('from', e.target.value)} />
        </label>
        <label>
          To
          <input type="date" value={filters.to} min={filters.from || undefined} onChange={(e) => set('to', e.target.value)} />
        </label>
        {isActive && (
          <button type="button" className="btn small" onClick={onReset}>
            Clear
          </button>
        )}
      </div>
    </div>
  );
}
