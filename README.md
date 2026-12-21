# RailTrack India — Advanced

A static multi-file train information web app for GitHub Pages.

## Project structure

- `index.html` — application layout
- `css/style.css` — responsive navy/green UI
- `js/config.js` — API configuration
- `js/api.js` — API client, timeout and error handling
- `js/app.js` — UI events and feature orchestration
- `js/search.js` — train search response normalization
- `js/schedule.js` — schedule stop normalization
- `js/live-status.js` — live status normalization
- `js/map.js` — GeoJSON route rendering
- `js/language.js` — English, Hindi and Gujarati translations

## Deploy to GitHub Pages

1. In your repository, create the `css`, `js`, and `assets` folders.
2. Upload the files keeping the exact folder structure.
3. Keep `index.html` in the repository root.
4. Open **Settings → Pages**.
5. Select **Deploy from a branch**, branch `main`, folder `/ (root)`, then Save.
6. Wait for GitHub Pages to finish deployment and reload the website.

## Data API

The app uses the public Loko API documented at https://loko.devh.in/docs with base URL `https://lokox.devh.in`.

Implemented endpoints:
- `GET /api/health`
- `GET /api/v1/search/train?q=...`
- `POST /api/v1/train/schedule`
- `POST /api/v1/train/live/status`
- `POST /api/v1/station/live`
- `GET /api/v1/live/exceptions`
- `GET /api/v1/train/:train_no/route`

The provider documentation states a limit of 4 requests per second. This app makes requests only after user actions and does not run background polling.

## Notes and limitations

- API response fields can evolve. The normalizers support common response shapes; if the provider changes its schema, update the relevant normalizer in `js/`.
- The route map uses Leaflet and OpenStreetMap tiles. An internet connection is required. Respect OpenStreetMap tile usage policy.
- This is an independent third-party client, not an official Indian Railways or CRIS application.
- A public client-side API is visible to visitors. Do not put private API keys or secrets in frontend files.
- Always verify important travel details using official NTES: https://enquiry.indianrail.gov.in/ntes/
