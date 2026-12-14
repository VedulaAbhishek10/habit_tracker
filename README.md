# Daily Health Tracker

A personal, offline-first health tracker (PWA) that replaces a paper log. One user, no login, no backend:
**all data is stored on the device** in IndexedDB (via Dexie).

Tracks sleep, eggs, protein (eggs + foods + yeast protein), supplements, fiber, water, exercise and a daily note,
with week/month graphs, a history calendar, a supplement streak, reminders, and CSV/JSON export + JSON restore.
Calories, weight and mood are optional extras (off by default). There is no fat tracking.

## Stack
Vite · React · TypeScript · Tailwind CSS v4 · Dexie · vite-plugin-pwa · Recharts · Vitest

## Setup and run
```bash
npm install
npm run dev        # http://localhost:5173 (also exposed on your LAN)
npm test           # unit tests (sleep, protein, streaks, chart data, backup, reminders, db)
npm run typecheck
npm run build      # production build into dist/
npm run preview    # serve the production build at http://localhost:4173
```
The service worker (offline + install) is generated at build time, so test PWA behavior with
`npm run build && npm run preview`, not `npm run dev`.

## Project layout
```
src/lib/         pure logic + data: sleep, protein, logic (streak, chart series), dates, db, backup, reminders
src/views/       Today, Graphs, History, Settings (+ Backup and Reminders cards)
src/components/  small UI primitives
```
Data model: one `days` row per local calendar date (`YYYY-MM-DD`), plus `supplements`, `foods` and a single
`settings` row. Protein totals are computed, never stored, so changing grams-per-egg updates history consistently.
Days with nothing logged are charted as gaps, not zeros. Stable IDs and `updatedAt` on every row, plus a versioned
JSON export, leave room for later cloud sync, a food database/barcode lookup, and smartwatch sleep import.

## Using it on a phone
Installing to the home screen, working offline and notifications all require **HTTPS** (or `localhost`).
A plain `http://192.168.x.x` dev URL loads the app but not the service worker. Deploy it (below), open the URL on
the phone, then:
- **Android/Chrome:** menu → *Install app* / *Add to Home screen*.
- **iPhone/iPad (Safari):** Share → *Add to Home Screen*. Notifications on iOS only work for the installed app.

Visit it once online so it can cache itself; after that it works with no connection.

## Backups (important)
Data lives only in the browser on that device. Clearing site data or uninstalling the app erases it.
Use **Settings → Back up now (JSON)** regularly (on phones it opens the share sheet so you can send it to Drive,
email, etc.). **Restore JSON** replaces everything on the device with the backup. **Export CSV** gives one row per
day for spreadsheets. Each browser/device has its own separate data, so use backup/restore to move between them.

## Reminders
Uses the Notifications API where supported. Without a server, a closed web app can’t be woken on a schedule, so
notifications fire while the app is open or running in the background, and an in-app reminder banner always appears
on Today after the chosen times. On iOS the app must be installed first.

## Deploy for free
The build uses relative asset paths (`base: './'`), so it works at a domain root or a subpath.

**Netlify** – push to GitHub, then *Add new site → Import from Git*. Build command `npm run build`, publish
directory `dist`. Or drag-and-drop the `dist/` folder at app.netlify.com/drop.

**Vercel** – import the repo; Vite is auto-detected (build `npm run build`, output `dist`).

**GitHub Pages** – add `.github/workflows/deploy.yml`:
```yaml
name: Deploy
on: { push: { branches: [main] } }
permissions: { contents: read, pages: write, id-token: write }
jobs:
  deploy:
    runs-on: ubuntu-latest
    environment: { name: github-pages, url: "${{ steps.d.outputs.page_url }}" }
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm }
      - run: npm ci && npm run build
      - uses: actions/upload-pages-artifact@v3
        with: { path: dist }
      - id: d
        uses: actions/deploy-pages@v4
```
then set *Settings → Pages → Source* to **GitHub Actions**.

Note: moving to a different domain later means a fresh, empty database. Export a JSON backup first and restore it
there.
