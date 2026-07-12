# 🏍️ Bullet Companion

A mileage, trip and maintenance companion for a classic Royal Enfield Bullet with a plain odometer (no fuel gauge). Built as an offline-first PWA — one codebase that works as a **web app** and installs on **Android** like a native app.

## How the mileage tracking works (reserve-to-reserve method)

Two kinds of fuel entries:

1. **Hit reserve** — the moment the bike goes to reserve, log the odometer. This is the anchor. (If you fill right then, add litres in the same entry.)
2. **Fill-up** — log every petrol fill whenever it happens: immediately, later that day, after riding some km in reserve, or as a top-up before reserve. Litres required, odometer optional.

Mileage = distance between two reserve points ÷ **all** petrol added between them. This is exact regardless of when you fill, because the tank is at the same reserve level at every reserve point — so whatever went in between two points is exactly what was burned. 5-digit odometer rollover (99,999 → 0) is handled automatically.

**Missed logging for a while?** Tick **"Fresh start"** on your next reserve entry — no mileage is calculated across the gap, and a clean tracking chain begins from that point. The app also flags implausible mileage results (missed-fill detector) and suggests marking a fresh start.

**Importing past records:** enter old reserve points and fills with their real dates — they slot into the timeline correctly. Wherever your old records have a gap (or where they end and live tracking begins), mark that reserve entry as a fresh start. Historical segments then show up in your mileage trend and averages without corrupting anything.

## Features

- **Fuel log** — reserve-point odometer, litres, price per litre, pump name. Auto mileage (km/L), cost/km, average over last 5 fills, mileage trend chart.
- **Trips** — start/end odometer, dates, route. **Per-trip mileage** computed from the reserve-to-reserve segments overlapping the trip's odometer range (weighted by km ridden in each segment), so a tour crossing multiple reserve points gets its true km/L. Fuel cost uses each segment's actual petrol price; portions not yet covered by a completed segment are estimated and finalise automatically after the next reserve. Expenses (food/toll/stay/misc) are shown separately from fuel, with total and cost/km.
- **Stats tab** — month-by-month report: distance travelled (interpolated from all odometer readings), litres consumed, fuel cost, that month's mileage, service charges, trip spend and cost/km. Includes monthly spend bar chart, year summary, petrol price trend, touring vs overall mileage comparison, and CSV export of the report.
- **Service history** — engine oil, tires (front/rear), general service, air filter, spark plug, brakes, chain, battery, etc. with odometer, cost, workshop and notes.
- **Reminders** — every rule is "X km and/or Y months after the last logged service of that type". Sensible Bullet defaults preloaded (oil 3,000 km/6 mo, rear tire 15,000 km, spark plug 10,000 km...), all editable, custom reminders supported. Overdue/due-soon alerts on the home screen.
- **Document expiry** — insurance, PUC, RC etc. with 30-day advance alerts.
- **Dashboard** — current odometer, last & average mileage, running cost, total spend, alerts.
- **Backup** — JSON export/restore (moves data between devices) and CSV export for Excel.
- Works fully **offline**, dark theme, big touch targets for use at the pump.

## Run it

**On PC:** just open `index.html` in a browser.

**On your Android phone (installable app):** PWAs need HTTPS, so host the folder for free — easiest options:

- **Netlify Drop** (drag & drop, no account code needed): go to https://app.netlify.com/drop and drop the `bike-companion` folder. You get a URL instantly.
- **GitHub Pages**: push this folder to a repo → Settings → Pages.

Then open the URL in Chrome on your phone → menu (⋮) → **Add to Home screen / Install app**. It runs offline after the first load.

> Data is stored on-device (localStorage). Export a JSON backup from **More → Backup** regularly.

## Backend sync (phase 2 roadmap)

Every record already carries `id` and `updatedAt`, so sync is drop-in later:

1. **Supabase (recommended, free tier)** — tables mirroring `fuel`, `trips`, `service`, `docs`, `reminders`, keyed by `id` with `updated_at`; simple last-write-wins sync on app open + after each save; email magic-link auth.
2. Keep localStorage as the source of truth (offline-first); backend is a mirror, so the app never blocks on the network.
3. The JSON backup format doubles as the migration payload — restore it into the backend once and you're synced.

## Feature ideas for later

- Fuel price history & spend-per-month charts
- Photo attachments for service bills / documents
- GPS-based live trip recording (distance without odometer)
- Multiple bikes support
- Push notifications for reminders (needs backend)
- Share trip summary card (image) to WhatsApp

## Themes

The UI is fully token-driven. Switch themes in **More → Appearance**:

- **Classic Dark** — amber on dark (the original)
- **RE Cluster** — matched to the Bullet 350 instrument pod: brushed black metal, white dial markings, orange needle, gold dial ring, pale-green LCD odometer panel

**Home layout** (More → Home layout) is independent of the color theme:

- **Instrument cluster** — analog mileage dial with gold ring and needle, LCD odometer window with a virtual fuel bar (litres above reserve, estimated from your fills and average mileage), and telltale warning lights (green N = nothing due; wrench/document icons light up when maintenance or paperwork needs attention)
- **Simple cards** — compact 2×2 stat grid

**Adding a theme = adding one CSS file.** Copy `themes/classic.css`, change the token values (colors, shadows, gauge colors), save as `themes/yourtheme.css`, and register it in the `THEMES` array at the top of `js/app.js` (id, name, three preview dots). No other code changes — all components, charts and the home gauge read colors from tokens.

## Files

| File | Purpose |
|---|---|
| `index.html` | Markup shell only |
| `css/base.css` | Structural styles (theme-agnostic, token-driven) |
| `themes/classic.css`, `themes/cluster.css` | Theme palettes (tokens only) |
| `js/app.js` | All application logic |
| `manifest.json` | PWA install metadata |
| `sw.js` | Service worker (offline caching) |
| `icon-192.png`, `icon-512.png` | App icons |
