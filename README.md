# Skiboy

Multi-region ski resort snow, weather, lift, and trail conditions web app.

Live at **[https://ski.boy.dev](https://ski.boy.dev)**. Part of the [boy.dev](https://boy.dev) suite.

## Regions

A single codebase builds region-specific sites via `VITE_REGION`:

- **WA / OR (`wa-or`)** — Washington & Oregon resorts (Crystal, Stevens, Mt. Hood, Mt. Bachelor, etc.)
- **Japan (`japan`)** — Hokkaido resorts (Niseko, Rusutsu, Kiroro, Furano, etc.)
- **Colorado (`colorado`)** — Summit County, Vail, Aspen, Steamboat, etc.
- **Northeast (`northeast`)** — Vermont, New Hampshire, Maine, and New York resorts

## Features

- Live snow and multi-day weather forecasts via **Open-Meteo** (all regions) and **NOAA / NWS** (US regions).
- Real-time lift and trail status via Liftie.info and custom resort scrapers.
- Interactive resort map powered by Leaflet.
- Area groupings, timezone-aware schedules, and PWA manifest support.

## Stack

- React 19 + TypeScript + Vite
- Leaflet / React-Leaflet
- Express backend (`server/`) for weather/lift proxying and scraping
- Vitest + React Testing Library

## Local Development

```bash
npm install

# Run frontend + backend together for a specific region
npm run dev:wa-or
npm run dev:japan
npm run dev:colorado
npm run dev:northeast
```

The Vite frontend runs on `http://localhost:5173` and proxies API requests to the Express backend on port `3001`.

### Environment Variables

| Variable | Description | Values |
|----------|-------------|--------|
| `VITE_REGION` | Region to build/run | `wa-or`, `japan`, `colorado`, `northeast` |
| `TIMEZONE` | Server timezone | e.g. `America/Los_Angeles`, `Asia/Tokyo`, `America/Denver`, `America/New_York` |
| `PORT` | Backend server port | Default `3001` (dev) |

## Build & Test

```bash
npm run build:wa-or      # or build:japan / build:colorado / build:northeast
npm run test:run         # Run Vitest unit tests
npm run lint             # Run ESLint
```

## License

[MIT](LICENSE)
