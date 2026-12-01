import { useMemo, useRef, useState } from 'react';
import EntryForm from './components/EntryForm.jsx';
import Filters from './components/Filters.jsx';
import DayGroup from './components/DayGroup.jsx';
import DownloadMenu from './components/DownloadMenu.jsx';
import { useLocalStorage } from './hooks/useLocalStorage.js';
import { TYPES, TYPE_KEYS, byTypeThenTime, countByType } from './constants.js';
import { toDateKey } from './utils/date.js';
import { saveBlob } from './utils/download.js';

const STORAGE_KEY = 'task-tracker.entries.v1';
const DEFAULT_FILTERS = { q: '', type: 'all', from: '', to: '' };
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

function isValidEntry(x) {
  return (
    x &&
    typeof x === 'object' &&
    typeof x.date === 'string' &&
    DATE_RE.test(x.date) &&
    TYPE_KEYS.includes(x.type) &&
    typeof x.title === 'string' &&
    x.title.trim() !== ''
  );
}

export default function App() {
  const [entries, setEntries] = useLocalStorage(STORAGE_KEY, []);
  const [editing, setEditing] = useState(null);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const importRef = useRef(null);

  const filtersActive =
    filters.q.trim() !== '' || filters.type !== 'all' || filters.from !== '' || filters.to !== '';

  const filtered = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    return entries.filter(
      (e) =>
        (filters.type === 'all' || e.type === filters.type) &&
        (!filters.from || e.date >= filters.from) &&
        (!filters.to || e.date <= filters.to) &&
        (!q || e.title.toLowerCase().includes(q) || (e.details || '').toLowerCase().includes(q))
    );
  }, [entries, filters]);

  const days = useMemo(() => {
    const map = new Map();
    for (const e of filtered) {
      if (!map.has(e.date)) map.set(e.date, []);
      map.get(e.date).push(e);
    }
    return [...map.entries()]
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([date, list]) => ({ date, entries: list.sort(byTypeThenTime) }));
  }, [filtered]);

  const totals = countByType(filtered);

  function handleSave(data) {
    if (editing) {
      setEntries((prev) =>
        prev.map((e) => (e.id === editing.id ? { ...e, ...data, updatedAt: Date.now() } : e))
      );
      setEditing(null);
    } else {
      setEntries((prev) => [...prev, { id: newId(), ...data, createdAt: Date.now() }]);
    }
  }

  function handleEdit(entry) {
    setEditing(entry);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleDelete(entry) {
    if (!window.confirm(`Delete "${entry.title}"?`)) return;
    setEntries((prev) => prev.filter((e) => e.id !== entry.id));
    if (editing?.id === entry.id) setEditing(null);
  }

  function exportData() {
    const blob = new Blob([JSON.stringify(entries, null, 2)], { type: 'application/json' });
    saveBlob(blob, `work-log-${toDateKey()}.json`);
  }

  async function importData(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data)) throw new Error('expected a list of entries.');
      const existingIds = new Set(entries.map((x) => x.id));
      const fresh = data
        .filter(isValidEntry)
        .map((x) => ({
          id: typeof x.id === 'string' && x.id ? x.id : newId(),
          date: x.date,
          type: x.type,
          title: x.title.trim(),
          details: typeof x.details === 'string' ? x.details : '',
          createdAt: Number(x.createdAt) || Date.now(),
        }))
        .filter((x) => !existingIds.has(x.id));
      setEntries([...entries, ...fresh]);
      const skipped = data.length - fresh.length;
      window.alert(
        `Imported ${fresh.length} ${fresh.length === 1 ? 'entry' : 'entries'}` +
          (skipped ? ` (${skipped} skipped as duplicate or invalid).` : '.')
      );
    } catch (err) {
      window.alert(`Could not import that file: ${err.message}`);
    }
  }

  return (
    <div className="app">
      <header className="app-header">
        <div>
          <h1>Daily Work Log</h1>
          <p>Features shipped, bugs fixed and R&amp;D, tracked day by day.</p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn"
            onClick={exportData}
            disabled={!entries.length}
            title="Back up all entries as a JSON file"
          >
            Export
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => importRef.current?.click()}
            title="Restore entries from a JSON backup"
          >
            Import
          </button>
          <input ref={importRef} type="file" accept=".json,application/json" hidden onChange={importData} />
          <DownloadMenu entries={entries} filtersActive={filtersActive} />
        </div>
      </header>

      <section className="stats" aria-label="Totals">
        {TYPE_KEYS.map((k) => (
          <div key={k} className={`stat type-${k}`}>
            <span className="stat-value">{totals[k]}</span>
            <span className="stat-label">{TYPES[k].plural}</span>
          </div>
        ))}
        <div className="stat">
          <span className="stat-value">{days.length}</span>
          <span className="stat-label">Days logged</span>
        </div>
      </section>

      <main className="layout">
        <aside className="sidebar">
          <EntryForm
            key={editing?.id ?? 'new'}
            initial={editing}
            onSave={handleSave}
            onCancel={() => setEditing(null)}
          />
        </aside>

        <section className="timeline">
          <Filters
            filters={filters}
            onChange={setFilters}
            onReset={() => setFilters(DEFAULT_FILTERS)}
            isActive={filtersActive}
          />

          {filtersActive && (
            <p className="result-note">
              Showing {filtered.length} of {entries.length} entries. Totals above match this filter.
            </p>
          )}

          {days.length === 0 ? (
            <div className="empty">
              {entries.length === 0 ? (
                <>
                  <h3>Nothing logged yet</h3>
                  <p>Add the first feature, bug fix or R&amp;D item you worked on today.</p>
                </>
              ) : (
                <>
                  <h3>No matching entries</h3>
                  <p>Try a different search, type or date range.</p>
                  <button type="button" className="btn" onClick={() => setFilters(DEFAULT_FILTERS)}>
                    Clear filters
                  </button>
                </>
              )}
            </div>
          ) : (
            days.map((d) => (
              <DayGroup
                key={d.date}
                date={d.date}
                entries={d.entries}
                editingId={editing?.id}
                onEdit={handleEdit}
                onDelete={handleDelete}
              />
            ))
          )}
        </section>
      </main>
    </div>
  );
}
