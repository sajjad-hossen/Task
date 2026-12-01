# Daily Work Log

A single-page React app for logging what you worked on each day: **features**, **bug fixes** and **R&D**.

## Run

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually http://localhost:5173).

## Features

- Log an entry with a date, type (Feature / Bug fix / R&D), title and optional details.
- Entries are grouped by date, newest first, with per-day counts.
- Search, filter by type and filter by date range. The totals at the top follow the filters.
- Edit or delete any entry.
- Copy a day's summary as plain text, for stand-ups or status reports.
- **Download** a report of the last 7, 30 or 90 days, or the last 12 months, as a PDF or an Excel file. Each period ends today and includes every entry in it, whatever filters are set.
- Export all entries to JSON and import them back (duplicates are skipped).

Data is saved in the browser's `localStorage`. Use **Export** now and then to keep a backup.
