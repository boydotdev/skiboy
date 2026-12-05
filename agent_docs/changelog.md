# Changelog

## December 2025

### Server Refactoring (Dec 13)
Split monolithic `server/index.js` into modular architecture:
- Routes: `server/routes/api.js` - API endpoint handlers
- Services: `server/services/weather.js`, `server/services/liftStatus.js` - Data fetching with caching
- Utils: `server/utils/cache.js`, `server/utils/weatherProcessing.js` - Shared utilities

**Benefits:**
- Separation of concerns
- Easier testing and maintenance
- Reusable caching layer
- Clearer data flow

### Christmas Mode (Dec 11)
Seasonal feature active December 15 - January 6:
- Animated snowfall effect
- Twinkly lights decoration
- Toggle in SettingsModal
- Date logic in `src/utils/christmas.ts`

### Offline Mode (Dec 11)
View cached trail maps when offline:
- Service worker with cache-first strategy for trail maps
- Offline detection via `useOnlineStatus` hook
- OfflineView component shows list of cached trail maps
- Trail maps remain accessible without internet connection

### WebP Trail Maps (Dec 11)
Converted trail maps from PNG/PDF to WebP format:
- 3x file size reduction
- Faster loading times
- Same visual quality
- All trail maps in `public/trail-maps/` now .webp

### Image Preloading (Dec 11)
Trail maps fully decoded before display:
- Uses `image.decode()` API to prevent progressive scan-in effect
- Preloading starts 100ms after app mount
- Non-blocking parallel loads
- `src/utils/imagePreloader.ts`

### Testing Infrastructure (Dec 10)
Added comprehensive testing setup:
- Vitest + React Testing Library
- 38 passing tests
- Coverage reporting
- Test utilities in `src/__tests__/`

### Northeast Region (Dec 10)
Added 16 resorts across Vermont, New Hampshire, Maine, and New York:
- Region config: `src/config/regions/northeast.json`
- Resort data: `src/data/regions/northeast.ts`
- Timezone: America/New_York

**Resorts added:**
- Vermont: Killington, Stowe, Sugarbush, Mad River Glen, Smugglers' Notch
- New Hampshire: Bretton Woods, Cannon Mountain, Loon Mountain, Waterville Valley
- Maine: Sugarloaf, Sunday River, Saddleback
- New York: Gore Mountain, Whiteface Mountain, Hunter Mountain, Belleayre Mountain

### Cloudflare Cache Purge (Dec 10)
Deploy script automatically purges CDN cache:
- Runs after successful deployments
- Uses Cloudflare API to purge all caches
- Ensures users see latest version immediately
- `deploy-all.sh` handles purging for all four sites

### MSN Weather Integration (Dec 9)
Added MSN weather source option (experimental):
- Alternative to Open-Meteo and NOAA
- Toggle in SettingsModal
- May provide different data coverage
- Status: Experimental, may be removed or improved
