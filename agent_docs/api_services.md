# API Services

## Weather Data (Open-Meteo)

### Endpoint

`GET /api/weather?lat={latitude}&lng={longitude}`

Proxied through Express backend which adds caching.

### Response Shape

```typescript
interface OpenMeteoResponse {
  current: {
    temperature_2m: number;      // Celsius
    wind_speed_10m: number;      // km/h
    snowfall: number;            // cm
    precipitation: number;       // mm
    weather_code: number;        // WMO code
  };
  hourly: {
    time: string[];              // ISO timestamps
    temperature_2m: number[];
    snowfall: number[];
    snow_depth: number[];
    wind_speed_10m: number[];
    precipitation: number[];
  };
}
```

### Weather Codes (WMO)

Common codes used in `getWeatherDescription()` and `getWeatherEmoji()`:

| Code | Description | Emoji |
|------|-------------|-------|
| 0 | Clear sky | sun |
| 1-3 | Partly cloudy | partly cloudy |
| 45-48 | Fog | fog |
| 71-77 | Snow | snowflake |
| 85-86 | Snow showers | cloud with snow |

Full mapping at `src/services/weather.ts:87-116`

### Caching

- Backend caches by rounded coordinates (2 decimal places)
- TTL: 5 minutes
- Cache key format: `"{lat},{lng}"` (e.g., "42.86,140.70")

## Lift Status

### Liftie API

`GET /api/liftie/resort/{resortId}`

Proxied to `https://liftie.info/api/resort/{id}`

**Response:**

```typescript
interface LiftieResponse {
  id: string;
  name: string;
  lifts: {
    status: Record<string, string>;  // { "Lift Name": "open" | "closed" | "hold" }
    stats: {
      open: number;
      closed: number;
      hold: number;
      scheduled: number;
      percentage: { open, closed, hold, scheduled };
    };
  };
  timestamp: {
    lifts: string;  // ISO timestamp
  };
}
```

**Supported resorts:**
- Niseko United (`niseko`)

### Scraping

`GET /api/scrape/{resortId}`

Proxied to resort website, returns raw HTML.

**Implemented parsers:**

| Resort | Parser | Pattern |
|--------|--------|---------|
| Rusutsu | `parseRusutsuStatus()` | Table rows with `.open`/`.closed` classes |
| Kiroro | `parseKiroroStatus()` | Japanese status markers (circle, X) |

Parser implementations: `src/services/liftStatus.ts:82-158`

### Adding New Scraping Targets

1. Add Vite proxy in `vite.config.ts`
2. Add case in `scrapeResortStatus()` switch
3. Implement parser returning `LiftStatus`:

```typescript
interface LiftStatus {
  open: number;
  closed: number;
  hold: number;
  total: number;
  percentage: number;
  lifts: Record<string, 'open' | 'closed' | 'hold' | 'scheduled'>;
  lastUpdated?: string;
}
```

## Service Worker & Offline Caching

### Registration (src/utils/serviceWorkerRegistration.ts)

Service worker is registered in `src/main.tsx` on app startup:

```typescript
registerServiceWorker();
```

**Features:**
- Only registers in production builds (`import.meta.env.DEV` check)
- Checks for service worker support before registration
- Handles updates: checks for new version every hour
- Logs all registration events to console with `[SW]` prefix

**Utility Functions:**
- `unregisterServiceWorker()`: Remove all service workers (debugging)
- `clearAllCaches()`: Clear all caches (debugging)

### Caching Behavior

**Trail Maps:**
- Path pattern: `/trail-maps/*`
- Strategy: Cache-first (check cache before network)
- Cache name: `trail-maps-v1`
- Automatically caches successful network responses

**App Shell:**
- Cached during install event: `/`, `/vite.svg`
- Cache name: `ski-conditions-v1`
- Network-first for updates, cache fallback when offline

**API Calls:**
- Path pattern: `/api/*`
- Not cached (external data, changes frequently)
- Fails gracefully when offline

### Cache Lifecycle

1. **Install**: Pre-cache app shell, skip waiting to activate immediately
2. **Activate**: Delete old cache versions, claim all clients
3. **Fetch**: Intercept requests, apply appropriate caching strategy
4. **Message**: Handle `SKIP_WAITING` and `CLEAR_CACHE` messages

### Saving Trail Maps Offline

Trail maps are cached individually when opened. Users can explicitly download the current region
from **Setup → Offline maps**. `preloadTrailMaps()` skips cached paths, fetches and stores missing
maps sequentially, and reports progress to the settings UI. The app never starts a bulk trail-map
download automatically.
