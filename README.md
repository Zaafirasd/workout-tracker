# Workout Tracker

A personal, offline-first workout tracker for a fixed 7-day rotation. No accounts, no
backend, no database — everything lives in `localStorage` on one device.

## Install on your phone

1. Open the Pages URL in your phone's browser.
2. Pick the rotation day you're starting on (one time only).
3. Add to Home Screen:
   - **Android / Chrome** — menu (⋮) → *Add to Home screen* / *Install app*
   - **iPhone / Safari** — Share → *Add to Home Screen*

After the first load it works with no connection at all. Opening it from the home screen
runs it fullscreen with no browser chrome.

## Where your data lives

Logged sets, numbers, and edited targets are stored in `localStorage` on that one device
and are never uploaded anywhere. That also means:

- Clearing the browser's site data wipes your history.
- It does not sync to another phone.
- Use **Settings → Export backup** now and then; **Import backup** restores it.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | App shell and first-run setup |
| `style.css` | Dark, mobile-first styling |
| `script.js` | Cycle logic, logging, streaks, history, trends, target editing |
| `manifest.json` | PWA metadata for home-screen install |
| `sw.js` | Service worker — caches the shell for offline use |
| `icons/` | App icons (192 / 512 / 180 px) |

## Editing the plan

Targets (sets and reps) are editable in-app under **Settings → Edit targets**, and those
edits persist. The seed plan itself lives at the top of `script.js` in `weeklyPlan` and
`dailyRoutine`; **Settings → Reset targets** restores it.

## After changing any file

Bump `CACHE` in `sw.js` (e.g. `workout-tracker-v1` → `-v2`) so installed copies pick up
the new version instead of serving the old cached one.

## Running locally

```bash
python -m http.server 8912
```

Then open `http://localhost:8912`. A `file://` URL will **not** work — browsers block
service workers and ignore the manifest on local files.
