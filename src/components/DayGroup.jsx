import { useState } from 'react';
import { TYPES, TYPE_KEYS, countByType } from '../constants.js';
import { formatDay, relativeLabel } from '../utils/date.js';
import { CheckIcon, CopyIcon, EditIcon, TrashIcon } from './Icons.jsx';

function dayToText(date, entries) {
  const lines = [formatDay(date)];
  for (const k of TYPE_KEYS) {
    const items = entries.filter((e) => e.type === k);
    if (!items.length) continue;
    lines.push('', `${TYPES[k].plural}:`);
    for (const e of items) {
      lines.push(`- ${e.title}`);
      if (e.details) lines.push(...e.details.split('\n').map((l) => `    ${l}`));
    }
  }
  return lines.join('\n');
}

export default function DayGroup({ date, entries, editingId, onEdit, onDelete }) {
  const [copied, setCopied] = useState(false);
  const counts = countByType(entries);
  const rel = relativeLabel(date);

  async function copySummary() {
    const text = dayToText(date, entries);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      window.prompt('Copy this summary:', text);
    }
  }

  return (
    <section className="day">
      <header className="day-head">
        <h3>
          {formatDay(date)}
          {rel && <span className="rel">{rel}</span>}
        </h3>
        <div className="day-meta">
          {TYPE_KEYS.filter((k) => counts[k]).map((k) => (
            <span key={k} className={`pill type-${k}`} title={TYPES[k].plural}>
              <span className="dot" />
              {counts[k]}
            </span>
          ))}
          <button
            type="button"
            className="icon-btn"
            onClick={copySummary}
            title="Copy this day's summary"
            aria-label="Copy this day's summary"
          >
            {copied ? <CheckIcon /> : <CopyIcon />}
          </button>
        </div>
      </header>

      <ul className="entries">
        {entries.map((e) => (
          <li key={e.id} className={`entry type-${e.type}${e.id === editingId ? ' is-editing' : ''}`}>
            <span className="badge">{TYPES[e.type].label}</span>
            <div className="entry-body">
              <p className="entry-title">{e.title}</p>
              {e.details && <p className="entry-details">{e.details}</p>}
            </div>
            <div className="entry-actions">
              <button type="button" className="icon-btn" onClick={() => onEdit(e)} title="Edit" aria-label="Edit">
                <EditIcon />
              </button>
              <button
                type="button"
                className="icon-btn danger"
                onClick={() => onDelete(e)}
                title="Delete"
                aria-label="Delete"
              >
                <TrashIcon />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
