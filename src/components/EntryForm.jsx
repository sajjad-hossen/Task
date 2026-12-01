import { useEffect, useRef, useState } from 'react';
import { TYPES, TYPE_KEYS } from '../constants.js';
import { toDateKey } from '../utils/date.js';

// The parent remounts this form (via `key`) when switching between
// "new entry" and "edit entry", so initial state comes straight from props.
export default function EntryForm({ initial, onSave, onCancel }) {
  const isEdit = Boolean(initial);
  const [date, setDate] = useState(initial?.date ?? toDateKey());
  const [type, setType] = useState(initial?.type ?? 'feature');
  const [title, setTitle] = useState(initial?.title ?? '');
  const [details, setDetails] = useState(initial?.details ?? '');
  const titleRef = useRef(null);

  useEffect(() => {
    if (isEdit) titleRef.current?.focus();
  }, [isEdit]);

  function submit(e) {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle || !date) return;
    onSave({ date, type, title: cleanTitle, details: details.trim() });
    if (!isEdit) {
      // Keep date and type so several items for the same day are quick to log.
      setTitle('');
      setDetails('');
      titleRef.current?.focus();
    }
  }

  function onKeyDown(e) {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) submit(e);
  }

  return (
    <form className={`card entry-form${isEdit ? ' editing' : ''}`} onSubmit={submit}>
      <h2>{isEdit ? 'Edit entry' : 'Log work'}</h2>

      <div className="type-picker" role="radiogroup" aria-label="Type of work">
        {TYPE_KEYS.map((k) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={type === k}
            className={`type-option type-${k}${type === k ? ' active' : ''}`}
            onClick={() => setType(k)}
          >
            <span className="dot" />
            {TYPES[k].label}
          </button>
        ))}
      </div>

      <label className="field">
        <span>Date</span>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
      </label>

      <label className="field">
        <span>What did you do?</span>
        <input
          ref={titleRef}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={TYPES[type].placeholder}
          required
        />
      </label>

      <label className="field">
        <span>
          Details <em>(optional)</em>
        </span>
        <textarea
          rows={3}
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Ticket ID, links, findings, notes…"
        />
      </label>

      <div className="form-actions">
        <span className="hint">Ctrl + Enter to save</span>
        {isEdit && (
          <button type="button" className="btn" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button type="submit" className="btn primary">
          {isEdit ? 'Save changes' : 'Add entry'}
        </button>
      </div>
    </form>
  );
}
