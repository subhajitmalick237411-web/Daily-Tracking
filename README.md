# CGL Daily Tracker

A fast, offline-capable daily tracker for the **SSC CGL 2027 + M.A. English Literature** master timetable (11 Dec 2026 to 30 Nov 2027).

- **Today**: each day's lectures, M.A. Literature and PYQ block as tick-off rows, with day progress, backlog and streak. Sundays show revision, mock test and analysis, with a mock score field.
- **Answer sheet**: all 893 lectures as OMR-style bubbles (GS 193, English 207, Reasoning 200, Maths 293). Filled = done, red ring = overdue.
- **Calendar**: month view showing complete, partial and missed days.
- **Backup**: export and import progress as JSON.

Progress is stored in the browser (`localStorage`). No account, no server, no tracking. Works offline once opened (service worker) and can be added to a phone home screen.

## Run locally

Open `index.html`, or serve the folder:

```bash
python3 -m http.server 8000
```

## Publish on GitHub Pages

1. Create a repository and push these files to the `main` branch.
2. In **Settings > Pages**, set **Source** to **GitHub Actions**.
3. The included workflow (`.github/workflows/pages.yml`) deploys on every push. Your tracker will be at `https://<user>.github.io/<repo>/`.

## Files

| File | Purpose |
| --- | --- |
| `data.js` | The audited schedule: every date, with lecture numbers and chapters |
| `app.js` | App logic |
| `style.css` | Styles (light and dark mode) |
| `sw.js`, `manifest.webmanifest` | Offline support and install |

## Changing the plan

`data.js` holds `window.PLAN.days`: one entry per date as `[date, [slot1, slot2, slot3], flag]`, where a slot is `[subject, number, topic]` or `null` for a free slot, and Sundays have `null` slots. Flag bit 1 = lighter day, bit 2 = rotation adjustment. Edit it, and bump `V` in `sw.js` so installed copies refresh.

## Licence

MIT
