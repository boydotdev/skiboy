# Skiboy

**Multi-region mountain intelligence dashboard — live snowfall totals, multi-day forecasts, freezing levels, lift status, trail maps, and interactive terrain maps across four ski regions.**

[![Live App](https://img.shields.io/badge/Live-ski.boy.dev-c8ff00?style=flat-square&logoColor=000)](https://ski.boy.dev)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue?style=flat-square)](LICENSE)
[![Stack](https://img.shields.io/badge/Stack-React%2019%20%C2%B7%20TypeScript%20%C2%B7%20Leaflet%20%C2%B7%20Express%20%C2%B7%20Vite-141614?style=flat-square)](#architecture--tech-highlights)

<p align="center">
  <img src="docs/screenshots/hero-conditions.png" alt="Skiboy Snow Desk dashboard showing Pacific Northwest live network status, snow leader, forecast window toggles, and pass filters" width="100%" />
</p>

## Showcase

<table>
  <tr>
    <td width="68%" align="center">
      <img src="docs/screenshots/interactive-map.png" alt="Skiboy interactive Leaflet terrain map with color-coded resort markers across Washington and Oregon" width="100%" />
      <br />
      <sub><b>Interactive Terrain Map</b> — Leaflet map of all regional resorts color-coded by pass and snow conditions</sub>
    </td>
    <td width="32%" align="center">
      <img src="docs/screenshots/mobile-conditions.png" alt="Skiboy mobile resort card showing Timberline Lodge recent snowfall, temperature, wind speed, trail map, webcams, and radar links" width="100%" />
      <br />
      <sub><b>Mobile Field Report</b> — Resort cards with 24h/48h/7d snowfall, live temp, wind, trail maps, webcams, and radar</sub>
    </td>
  </tr>
</table>

## Supported Regions

One codebase builds region-specific deployments via `VITE_REGION`:

- **Pacific Northwest (`wa-or`)** — Washington & Oregon Cascades (*Mt. Baker, Crystal Mountain, Stevens Pass, Snoqualmie, Timberline, Mt. Hood Meadows, Mt. Bachelor, and more*)
- **Japan (`japan`)** — Hokkaido powder destinations (*Niseko, Rusutsu, Kiroro, Furano, Asahidake, etc.*)
- **Colorado (`colorado`)** — Front Range, Summit County, Vail, Aspen, Steamboat, and San Juans
- **Northeast (`northeast`)** — Vermont, New Hampshire, Maine, and New York mountains

## Key Features

- **Live Weather & Multi-Window Forecasts** — Aggregates **Open-Meteo** (all regions) and **NOAA / NWS** (US regions) with swipeable `Now`, `+24h`, `+48h`, and `+72h` forecast windows plus **Snowfall Rankings**.
- **Pass & Zone Filtering** — Filter instantly across *Epic*, *Ikon*, *Indy*, and *Indie* resorts, reorder or collapse mountain zones, and switch metric/imperial units.
- **Trail Maps, Webcams & Radar** — Built-in high-resolution regional trail-map viewer, webcam modal, radar shortcuts, and interactive **Leaflet** terrain view.
- **Offline-Aware PWA** — Stale-while-revalidate caching, local preference persistence, timezone-aware schedules, and offline fallback view.

## Architecture & Tech Highlights

| Layer | Implementation |
| --- | --- |
| **Regional Virtual Modules** | Custom Vite plugin (`vite.config.ts`) injects only the active region's resort catalog and trail-map assets into each build |
| **Frontend** | React 19 + TypeScript with lazy-loaded Leaflet map, trail map, webcam, snowfall ranking, and settings modals |
| **Backend Proxy (`server/`)** | Express server with batched background polling, rate-limit-friendly caching, Liftie.info + custom scrapers, and `/api/conditions` + health endpoints |
| **Testing** | Vitest + React Testing Library + jsdom unit & component coverage |

## Local Development

```sh
npm ci

# Run the Vite frontend + Express backend together for a region
npm run dev:wa-or       # Pacific Northwest (America/Los_Angeles)
npm run dev:japan       # Hokkaido (Asia/Tokyo)
npm run dev:colorado    # Colorado (America/Denver)
npm run dev:northeast   # Northeast (America/New_York)
```

The Vite frontend runs at **http://localhost:5173** and proxies `/api` to the Express backend on port `3001`.

### Environment Variables

| Variable | Description | Values |
| --- | --- | --- |
| `VITE_REGION` | Region bundled into the frontend | `wa-or`, `japan`, `colorado`, `northeast` |
| `REGION` | Region polled by `server/index.js` | `wa-or`, `japan`, `colorado`, `northeast` |
| `TIMEZONE` | IANA timezone for schedules & forecasts | e.g. `America/Los_Angeles`, `Asia/Tokyo`, `America/Denver`, `America/New_York` |
| `PORT` | Express server port | Default `3001` |

### Build & Test

```sh
npm run build:wa-or     # or build:japan / build:colorado / build:northeast
npm run test:run        # Run Vitest suite
npm run lint            # Run ESLint
```

## License

Released under the [MIT License](LICENSE).
