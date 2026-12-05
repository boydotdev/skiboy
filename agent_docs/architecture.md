# Architecture

## Data Flow

```
Open-Meteo API ─────┐
                    │
Liftie.info API ────┼──> Express Backend ──> Vite Proxy ──> React App
                    │    (server/index.js)   (vite.config.ts)
Resort Websites ────┘    [caching]
(scraping)
```

## State Management

All state lives in `src/App.tsx`:

- `resortsWithWeather` - Resort data combined with fetched weather/lift status
- `units` - Display units (metric/imperial)
- `viewMode` - cards/map toggle
- `collapsedAreas` - Persisted to localStorage
- `selectedTrailMap` - Currently open trail map modal
- `isOnline` - Connectivity status from `useOnlineStatus` hook

## Component Hierarchy

```
App
├── (when online)
│   ├── AreaSection (×N: per region)
│   │   └── ResortCard (per resort)
│   │       └── Weather display, lift status bar, action links
│   ├── ResortMap (Leaflet)
│   │   └── Markers with popups
│   └── SnowfallRanking (collapsible)
├── (when offline)
│   └── OfflineView
│       └── List of cached trail maps
└── TrailMapModal (pinch zoom, pan gestures)
    └── Loading spinner during image load
```

## Frontend Delivery

Every deployed site is a compile-time regional build, not a runtime switch:

- `vite.config.ts` exposes only the active config and resort catalogue through
  `virtual:region-config` and `virtual:region-resorts`. Data for the other three regions is not
  shipped to the browser.
- Leaflet, the terrain view, modals, settings, rankings, the offline view, and seasonal effects are
  loaded with `React.lazy`. The 151 KB Leaflet vendor chunk and its CSS are fetched only after the
  user opens **Terrain**.
- Vite's public-directory copy is disabled. The regional public-assets plugin copies common public
  files plus the exact trail-map paths referenced by the active region. Source assets remain in the
  repository, but unrelated maps never enter that region's `dist/` or deployment tarball.

Run all four `npm run build:{region}` commands after changing the build plugin or resort asset paths;
the plugin fails the build when a referenced map is missing or points outside its region.

## Type Definitions (src/types.ts)

Key interfaces:

- `Resort` - Static resort data (id, name, coordinates, elevation, pass type)
- `WeatherData` - Current conditions + hourly data + snowfall summaries
- `LiftStatus` - Open/closed counts, individual lift states
- `ResortWithWeather` - Resort + fetched data + loading/error state

## Services

### Weather Service (src/services/weather.ts)

- Fetches from `/api/weather` (proxied to Express backend)
- Calculates snowfall summaries (12h, 48h, 7d) from hourly data
- Provides `getWeatherDescription()` and `getWeatherEmoji()` helpers

### Lift Status Service (src/services/liftStatus.ts)

Two strategies based on `resort.liftStatusType`:

1. **liftie** - API call to `/api/liftie/resort/{id}` (proxied to liftie.info)
2. **scrape** - HTML fetch from `/api/scrape/{id}` with regex parsing

Scraping parsers:
- `parseRusutsuStatus()` - Looks for table rows with status classes
- `parseKiroroStatus()` - Looks for lift names with status markers

## Express Backend (server/index.js)

- Weather endpoint with 5-minute in-memory cache
- Cache key based on rounded coordinates (2 decimal places)
- Serves static files from `/dist` in production

## Vite Proxy Configuration (vite.config.ts)

Vite has a single proxy configuration that forwards all API requests to the Express backend:

| Route | Target | Purpose |
|-------|--------|---------|
| `/api/*` | localhost:3001 | All API requests forwarded to Express backend |

The Express backend (port 3001) then handles all routing:
- `/api/conditions` - Main unified conditions endpoint
- `/api/weather` - Legacy weather endpoint (backwards compatibility)
- `/api/liftie/*` - Liftie API proxy with caching
- `/api/scrape/:resortId` - HTML scraping proxy with caching
- `/api/webcam` - Webcam image proxy (bypasses hotlink protection)

## Offline Functionality

### Service Worker (public/service-worker.js)

The service worker provides offline caching capabilities:

**Caching Strategy:**
- **Trail maps** (`/trail-maps/*`): Cache-first strategy
  - Checks cache first, falls back to network
  - Successful responses are cached automatically
- **App assets**: Network-first with cache fallback
  - Tries network first, caches successful responses
  - Falls back to cache when offline
- **API calls** (`/api/*`): No caching (let them fail when offline)

**Cache Management:**
- `ski-conditions-v1`: App shell cache (index, vite.svg)
- `trail-maps-v1`: Trail map images cache
- Old caches are automatically cleaned up on activation

**Error Handling:**
- Returns proper 503 response for uncached resources instead of undefined
- Handles cache misses gracefully without breaking the app

### User-directed offline downloads (src/utils/imagePreloader.ts)

The dashboard does not download the region's full map library in the background. Opening a trail
map caches that map through the service worker. **Setup → Offline maps** lets the user explicitly
save every map for the current region, with progress, cached-count, retry, and clear controls.
Downloads run sequentially to protect the live conditions request and are written directly to Cache
Storage so the control works reliably even before the service worker takes control.

### Offline Detection (src/hooks/useOnlineStatus.ts)

Custom hook that monitors browser online/offline events:

```typescript
const isOnline = useOnlineStatus();
```

Returns `true` when online, `false` when offline.

### Offline View (src/components/OfflineView.tsx)

Special view shown when `isOnline` is `false`:

- Displays "No Connection" message
- Inspects Cache Storage and lists only maps actually saved on that device
- Allows users to view trail maps offline
- Explains how to save the region when no cached maps are present

### Trail Map Modal Enhancements

- Loading spinner shown while image loads
- `onLoad` event handler sets `imageLoaded` state
- Hides image with `.loading` class until loaded
- Supports pinch-to-zoom and pan gestures for mobile
- Works offline if image is cached by service worker

## Backend Architecture

### Unified Conditions API Pattern

The backend pre-computes all resort data every 5 minutes, frontend fetches from `/api/conditions`:

**Benefits:**
- Single API call instead of N+1 weather/lift requests
- Consistent data across all resorts
- Backend handles rate limiting and caching
- Faster frontend rendering

**Implementation:**
- `server/routes/api.js` - Handles `/api/conditions` endpoint
- `server/services/weather.js` - Fetches and caches weather data
- `server/services/liftStatus.js` - Fetches and caches lift status
- `server/utils/cache.js` - In-memory TTL cache
- `server/utils/weatherProcessing.js` - Data transformation

### Initial Load Tracking

Backend signals `initialLoadComplete: false` during first data fetch:

```typescript
{
  initialLoadComplete: false,
  resorts: []
}
```

Frontend polls every 2 seconds until `initialLoadComplete: true`, then switches to normal 5-minute refresh cycle.

### Stale-While-Revalidate Pattern

Frontend shows cached data immediately while refreshing in background:

1. Load cached data from previous fetch
2. Display to user instantly
3. Fetch fresh data in background
4. Update UI when fresh data arrives

Implemented in `src/App.tsx` with `resortsWithWeather` state.

## Caching Strategy

### Server-Side Caching

All caching handled by `server/utils/cache.js`:

| Data Type | TTL | Cache Key |
|-----------|-----|-----------|
| Weather data | 5 min | Rounded coordinates (2 decimals) |
| Liftie API | 5 min | Resort ID |
| Scraping results | 10 min | Resort ID |

**Weather cache key example:**
- Input: lat=42.8612, lng=140.7028
- Cache key: "42.86,140.70"
- Allows coordinate clustering for nearby resorts

### Client-Side Caching

Service worker caching strategy:

| Resource Type | Strategy | Cache Name |
|--------------|----------|------------|
| Trail maps | Cache-first | `trail-maps-v1` |
| App shell | Network-first with fallback | `ski-conditions-v1` |
| API calls | No caching | N/A |

### Trail Map Downloads

`src/utils/imagePreloader.ts` checks `trail-maps-v1`, fetches only missing files, writes responses to
Cache Storage, and decodes each image before continuing. Bulk downloads happen only after the user
chooses **Save region offline**; normal browsing caches maps one at a time when they are opened.

## Data Sources

### Weather APIs

#### Open-Meteo (All Regions)
- Free tier: Unlimited requests
- Endpoint: `https://api.open-meteo.com/v1/forecast`
- Data: Current conditions, hourly forecasts, snowfall, wind
- Coverage: Global
- Backend: `server/services/weather.js`

#### NOAA/NWS (US Regions Only)
- Government weather service
- Endpoint: `https://api.weather.gov/points/{lat},{lng}`
- Data: Detailed forecasts, alerts, observations
- Coverage: United States only
- Backend: `server/services/weather.js`

#### MSN Weather (Experimental)
- Alternative weather source
- Status: Experimental, may be removed
- Toggle in SettingsModal
- Coverage: Unknown, being evaluated

### Lift Status Sources

#### Liftie API
- Endpoint: `https://liftie.info/api/resort/{id}`
- Coverage: Major resorts worldwide
- Data format: Structured JSON with lift names and status
- Status values: "open", "closed", "hold", "scheduled"
- Backend: `server/services/liftStatus.js`

#### HTML Scraping
Used for resorts not in Liftie database:

| Resort | URL | Parser | Pattern |
|--------|-----|--------|---------|
| Rusutsu | rusutsu.com | `parseRusutsuStatus()` | Table rows with `.open`/`.closed` classes |
| Kiroro | kiroro.co.jp | `parseKiroroStatus()` | Japanese status markers (◯=open, ✕=closed) |

**Scraping implementation:**
- `server/services/liftStatus.js` - Fetching and parsing
- 10-minute cache TTL (longer than API to reduce scraping frequency)
- Regex patterns match HTML structure
- Fallback: Return null if parsing fails

### Trail Maps

Static WebP images served from `public/trail-maps/`:

**Format:** WebP (3x smaller than PNG/JPEG)
**Naming:** `{resort-id}.webp`
**Offline:** Cached by service worker for offline viewing
**Loading:** Decoded on demand; bulk decoding is available through **Setup → Offline maps**

**Sources:**
- Resort official websites
- PDF trail maps converted to images
- Manual screenshots where necessary
