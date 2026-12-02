# GG4 — Sleek Web OS

A lightweight, browser-based operating system designed for GitHub Pages, Windows, and school-managed CTL NL72 Chromebooks.

## Included Files
- `index.html` — Core markup, animated startup screen, desktop, taskbar, and Start menu
- `styles.css` — Sleek dark/light theme engine and window manager styles
- `app.js` — Window manager, hybrid virtual/local file system, 8 built-in apps, and 45-second auto-updater
- `version.json` — Build manifest for cache-bypassed automatic updates

## Deploying to GitHub Pages
1. Extract all files from `gg4-web-os.zip` into the root of your GitHub repository.
2. In your GitHub repo, go to **Settings → Pages** and set the source to deploy from your `main` branch (`/ (root)`).
3. Whenever you push an update, increment the version string (e.g., `2026-12-03.1`) in `version.json`, `app.js`, and the `?v=` query parameters in `index.html`.
