import { useEffect, useId, useRef, useState } from 'react';
import { PERIODS } from '../constants.js';
import { useLocalStorage } from '../hooks/useLocalStorage.js';
import { daysAgoKey, formatShort, toDateKey } from '../utils/date.js';
import { DownloadIcon } from './Icons.jsx';

const FORMATS = [
  { key: 'pdf', label: 'PDF' },
  { key: 'xlsx', label: 'Excel' },
];

const DEFAULT_PREFS = { period: '30d', format: 'pdf' };

function Choice({ label, options, value, onChange }) {
  return (
    <div className="choice">
      <span className="choice-label">{label}</span>
      <div className="seg" role="group" aria-label={label} style={{ '--n': options.length }}>
        {options.map((o) => (
          <button key={o.key} type="button" aria-pressed={value === o.key} onClick={() => onChange(o.key)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function DownloadMenu({ entries, filtersActive }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [prefs, setPrefs] = useLocalStorage('task-tracker.download.v1', DEFAULT_PREFS);
  const rootRef = useRef(null);
  const toggleRef = useRef(null);
  const panelId = useId();

  const period = PERIODS.find((p) => p.key === prefs?.period) ?? PERIODS[1];
  const format = FORMATS.some((f) => f.key === prefs?.format) ? prefs.format : DEFAULT_PREFS.format;
  const to = toDateKey();
  const from = daysAgoKey(period.days - 1);
  const inRange = open ? entries.filter((e) => e.date >= from && e.date <= to) : [];

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e) {
      if (!rootRef.current?.contains(e.target)) setOpen(false);
    }
    function onKeyDown(e) {
      if (e.key === 'Escape') {
        setOpen(false);
        toggleRef.current?.focus();
      }
    }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const setPref = (key, value) => setPrefs({ ...DEFAULT_PREFS, ...prefs, [key]: value });

  async function download() {
    setBusy(true);
    try {
      const { downloadReport } = await import('../utils/report.js');
      await downloadReport({ format, entries: inRange, from, to, periodLabel: period.label });
      setOpen(false);
    } catch (err) {
      console.error(err);
      window.alert(`Could not create the file: ${err.message}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="download" ref={rootRef}>
      <button
        ref={toggleRef}
        type="button"
        className="btn primary with-icon"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        disabled={!entries.length}
      >
        <DownloadIcon />
        Download
      </button>

      {open && (
        <div className="download-panel card" id={panelId} role="dialog" aria-label="Download a report">
          <Choice
            label="Period"
            options={PERIODS.map((p) => ({ key: p.key, label: p.short }))}
            value={period.key}
            onChange={(v) => setPref('period', v)}
          />
          <Choice label="Format" options={FORMATS} value={format} onChange={(v) => setPref('format', v)} />

          <p className="download-summary" aria-live="polite">
            {inRange.length ? (
              <strong>{inRange.length === 1 ? '1 entry' : `${inRange.length} entries`}</strong>
            ) : (
              <strong>No entries</strong>
            )}{' '}
            from {formatShort(from)} to {formatShort(to)}
          </p>
          {filtersActive && (
            <p className="download-note">Includes every entry in the period, not only the filtered ones.</p>
          )}

          <button
            type="button"
            className="btn primary with-icon block"
            onClick={download}
            disabled={busy || !inRange.length}
          >
            <DownloadIcon />
            {busy ? 'Preparing…' : `Download ${format === 'pdf' ? 'PDF' : 'Excel'}`}
          </button>
        </div>
      )}
    </div>
  );
}
