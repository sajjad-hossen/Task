// Builds the PDF and Excel reports offered by the Download menu.
// The PDF and Excel libraries are loaded only when a file is requested,
// so they don't slow down the first page load.

import { TYPES, TYPE_KEYS, byDateThenType, countByType } from '../constants.js';
import { formatShort, parseDateKey, toDateKey } from './date.js';
import { saveBlob } from './download.js';

const APP_NAME = 'Daily Work Log';

// Light-theme colours from index.css.
const COLORS = {
  text: [27, 32, 39],
  muted: [95, 104, 115],
  border: [225, 228, 233],
  dayRow: [241, 243, 246],
  primary: [47, 111, 237],
  feature: [23, 128, 90],
  bug: [194, 61, 55],
  rnd: [106, 78, 214],
};

const toHex = (rgb) => '#' + rgb.map((n) => n.toString(16).padStart(2, '0')).join('');

// The built-in PDF fonts only cover Latin-1, so if the browser's locale
// formats dates in another script, fall back to English for the PDF.
const LATIN1 = /^[\x00-\xff–—‘’“”•…]*$/;
function pdfSafe(format) {
  const s = format(undefined);
  return LATIN1.test(s) ? s : format('en-GB');
}

const pdfDay = (key) =>
  pdfSafe((locale) =>
    parseDateKey(key).toLocaleDateString(locale, {
      weekday: 'long',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  );
const pdfShort = (key) => pdfSafe((locale) => formatShort(key, locale));

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/**
 * Creates the report and starts the download.
 * @param {object} opts
 * @param {'pdf'|'xlsx'} opts.format
 * @param {object[]} opts.entries  Entries already limited to the period.
 * @param {string} opts.from       First day, "YYYY-MM-DD".
 * @param {string} opts.to         Last day, "YYYY-MM-DD".
 * @param {string} opts.periodLabel  e.g. "Last 30 days".
 */
export async function downloadReport({ format, entries, from, to, periodLabel }) {
  const report = {
    entries: [...entries].sort(byDateThenType),
    from,
    to,
    periodLabel,
    generated: toDateKey(),
  };
  const base = `work-log_${from}_to_${to}`;
  if (format === 'xlsx') {
    saveBlob(await buildExcel(report), `${base}.xlsx`);
  } else {
    saveBlob(await buildPdf(report), `${base}.pdf`);
  }
}

function groupByDay(entries) {
  const days = new Map();
  for (const e of entries) {
    if (!days.has(e.date)) days.set(e.date, []);
    days.get(e.date).push(e);
  }
  return days;
}

/* ---------------------------------- PDF ---------------------------------- */

async function buildPdf({ entries, from, to, periodLabel, generated }) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);

  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 40;
  const contentW = pageW - margin * 2;
  const days = groupByDay(entries);
  const totals = countByType(entries);

  doc.setProperties({ title: `${APP_NAME} – ${periodLabel}` });

  // Title block
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(...COLORS.text);
  doc.text(APP_NAME, margin, 56);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(...COLORS.muted);
  doc.text(`${periodLabel}  ·  ${pdfShort(from)} – ${pdfShort(to)}`, margin, 74);
  doc.text(`Generated ${pdfShort(generated)}`, pageW - margin, 56, { align: 'right' });

  // Totals, styled like the cards at the top of the app
  const stats = [
    ...TYPE_KEYS.map((k) => ({ value: totals[k], label: TYPES[k].plural, color: COLORS[k] })),
    { value: days.size, label: 'Days logged', color: COLORS.primary },
  ];
  const gap = 8;
  const boxW = (contentW - gap * (stats.length - 1)) / stats.length;
  const boxY = 92;
  const boxH = 50;
  stats.forEach((s, i) => {
    const x = margin + i * (boxW + gap);
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.75);
    doc.roundedRect(x, boxY, boxW, boxH, 4, 4, 'S');
    doc.setFillColor(...s.color);
    doc.rect(x, boxY, boxW, 3, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(...COLORS.text);
    doc.text(String(s.value), x + 12, boxY + 25);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...COLORS.muted);
    doc.text(s.label, x + 12, boxY + 40);
  });

  // One table for the whole period, with a heading row for each day
  const body = [];
  for (const [date, list] of days) {
    body.push([
      {
        content: `${pdfDay(date)}   ·   ${plural(list.length, 'entry', 'entries')}`,
        colSpan: 3,
        styles: { fontStyle: 'bold', fillColor: COLORS.dayRow, textColor: COLORS.text, fontSize: 9.5 },
      },
    ]);
    for (const e of list) {
      body.push([
        { content: TYPES[e.type].label, styles: { textColor: COLORS[e.type], fontStyle: 'bold' } },
        e.title,
        e.details || '',
      ]);
    }
  }

  autoTable(doc, {
    startY: boxY + boxH + 18,
    margin: { left: margin, right: margin, top: 40, bottom: 48 },
    head: [['Type', 'What was done', 'Details']],
    body,
    theme: 'plain',
    styles: {
      font: 'helvetica',
      fontSize: 9,
      textColor: COLORS.text,
      cellPadding: { top: 5, right: 6, bottom: 5, left: 6 },
      valign: 'top',
      overflow: 'linebreak',
      lineColor: COLORS.border,
      lineWidth: { bottom: 0.5 },
    },
    headStyles: { fontStyle: 'bold', fontSize: 8, textColor: COLORS.muted },
    columnStyles: {
      0: { cellWidth: 58 },
      1: { cellWidth: 200 },
      2: { textColor: COLORS.muted },
    },
    rowPageBreak: 'avoid',
  });

  // Footer on every page
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.muted);
    doc.text(`${APP_NAME}  ·  ${periodLabel}`, margin, pageH - 24);
    doc.text(`Page ${i} of ${pages}`, pageW - margin, pageH - 24, { align: 'right' });
  }

  return doc.output('blob');
}

/* --------------------------------- Excel --------------------------------- */

// Excel stores dates without a time zone; build them in UTC so a
// "YYYY-MM-DD" key never shifts to the day before or after.
function excelDate(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

async function buildExcel({ entries, from, to, periodLabel, generated }) {
  const { default: writeExcelFile } = await import('write-excel-file/browser');
  const totals = countByType(entries);
  const dayCount = groupByDay(entries).size;

  const head = (value) => ({
    value,
    fontWeight: 'bold',
    backgroundColor: '#EEF0F3',
    bottomBorderStyle: 'thin',
    bottomBorderColor: toHex(COLORS.border),
  });

  const entryRows = [
    ['Date', 'Type', 'Title', 'Details'].map(head),
    ...entries.map((e) => [
      { value: excelDate(e.date), type: Date, format: 'ddd, d mmm yyyy', alignVertical: 'top', align: 'left' },
      {
        value: TYPES[e.type].label,
        textColor: toHex(COLORS[e.type]),
        fontWeight: 'bold',
        alignVertical: 'top',
      },
      { value: e.title, wrap: true, alignVertical: 'top' },
      e.details ? { value: e.details, wrap: true, alignVertical: 'top' } : null,
    ]),
  ];

  const label = (value) => ({ value, fontWeight: 'bold', textColor: toHex(COLORS.muted) });
  const date = (key) => ({ value: excelDate(key), type: Date, format: 'd mmm yyyy', align: 'left' });
  const num = (value) => ({ value, type: Number, align: 'left' });

  const summaryRows = [
    [{ value: APP_NAME, fontWeight: 'bold', fontSize: 14 }, null],
    [null, null],
    [label('Period'), periodLabel],
    [label('From'), date(from)],
    [label('To'), date(to)],
    [label('Generated'), date(generated)],
    [null, null],
    ...TYPE_KEYS.map((k) => [label(TYPES[k].plural), num(totals[k])]),
    [label('Total entries'), num(entries.length)],
    [label('Days logged'), num(dayCount)],
  ];

  return writeExcelFile([
    {
      sheet: 'Entries',
      data: entryRows,
      columns: [{ width: 18 }, { width: 11 }, { width: 50 }, { width: 70 }],
      stickyRowsCount: 1,
    },
    {
      sheet: 'Summary',
      data: summaryRows,
      columns: [{ width: 16 }, { width: 22 }],
    },
  ]).toBlob();
}
