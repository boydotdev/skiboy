# Adding New Ski Resorts

## Steps

### 1. Add Resort Data

Edit the appropriate region file and add a new entry to the `resorts` array:

- **Japan**: `src/data/regions/japan.ts`
- **Colorado**: `src/data/regions/colorado.ts`
- **WA/OR**: `src/data/regions/wa-or.ts`
- **Northeast**: `src/data/regions/northeast.ts`

```typescript
{
  id: 'resort-slug',              // Unique identifier (kebab-case)
  name: 'Resort Name',            // Display name
  japaneseName: 'リゾート名',       // Optional: Japanese name (Japan region only)
  area: 'niseko',                 // Area ID (see region config for valid values)
  pass: 'independent',            // 'epic' | 'ikon' | 'indy' | 'independent'
  latitude: 43.0000,              // Decimal coordinates
  longitude: 140.0000,
  elevation: {
    base: 200,                    // Base elevation (meters for Japan, feet for US)
    summit: 800,                  // Summit elevation
  },
  lifts: 5,                       // Number of lifts
  runs: 15,                       // Number of runs
  website: 'https://example.com/',
  trailMapUrl: 'https://example.com/trail-map/',
  trailMapImage: '/trail-maps/region/resort-slug.webp',  // Optional
  liftStatusUrl: 'https://...',                           // Optional
  liftStatusType: 'liftie',                               // Optional: 'liftie' | 'scrape'
  webcamUrl: 'https://...',                               // Optional
  webcams: [...],                                         // Optional: array of webcam objects
}
```

### 2. Add New Area (if needed)

If adding a resort in a new area not already defined in the region:

1. Update the region's config file (e.g., `src/config/regions/japan.ts`):
   ```typescript
   export const japanConfig: RegionConfig = {
     // ...
     areas: ['niseko', 'otaru', 'asahikawa', 'new-area'],
     areaNames: {
       // ...
       'new-area': 'New Area Name',
     },
   };
   ```

2. The area is automatically available - no changes needed to `App.tsx` or `types.ts`

### 3. Add Trail Map Image (optional)

Place trail map images in the `public/trail-maps/{region}/` directory:

- **Japan**: `public/trail-maps/japan/resort-slug.webp`
- **Colorado**: `public/trail-maps/colorado/resort-slug.webp`
- **WA/OR**: `public/trail-maps/wa-or/resort-slug.webp`
- **Northeast**: `public/trail-maps/northeast/resort-slug.webp`

**Important Notes:**
- Use WebP format for best compression (typically 3x smaller than JPEG/PNG)
- The regional build copies only `trailMapImage` paths referenced by that region's data file
- Opening a map caches it; users can bulk-save the region from **Setup → Offline maps**
- File naming should match resort ID: `resort-slug.webp`
- Trail maps enable offline functionality for that resort

### 4. Configure Lift Status (optional)

**For Liftie-supported resorts:**

1. Check if resort exists at `https://liftie.info/api/resort/{id}`
2. Set `liftStatusType: 'liftie'` and `liftStatusUrl` to the API URL in your resort data

**For scraping (new resort websites):**

1. Add the URL to `SCRAPE_URLS` in `server/services/liftStatus.js`:
   ```javascript
   export const SCRAPE_URLS = {
     'resort-slug': 'https://resort.com/lift-status-page/',
     // ...
   };
   ```

2. Add parser function in `server/services/liftStatus.js`:
   ```javascript
   function parseResortSlugStatus(html) {
     // Parse HTML to extract lift status
     // Return object with: { open, closed, hold, total, percentage, lifts }
   }
   ```

3. Add case in `scrapeResortStatus()` function:
   ```javascript
   switch (resortId) {
     case 'resort-slug':
       return parseResortSlugStatus(html);
     // ...
   }
   ```

**Note:** The Express backend handles all API proxying automatically via `/api` routes. No Vite proxy configuration is needed.

## Reference

### Type Definitions
- Resort interface: `src/types.ts:4-25`
- Region config interface: `src/config/types.ts`

### Resort Data Files
- Japan resorts: `src/data/regions/japan.ts`
- Colorado resorts: `src/data/regions/colorado.ts`
- WA/OR resorts: `src/data/regions/wa-or.ts`
- Northeast resorts: `src/data/regions/northeast.ts`

### Region Configuration Files
- Japan config: `src/config/regions/japan.ts`
- Colorado config: `src/config/regions/colorado.ts`
- WA/OR config: `src/config/regions/wa-or.ts`
- Northeast config: `src/config/regions/northeast.ts`

### Backend Services
- Lift status scraping: `server/services/liftStatus.js`
- Weather data: `server/services/weather.js`
- API routes: `server/routes/api.js`

### Examples
- See existing resorts in region files for complete examples
- Rusutsu and Kiroro in `src/data/regions/japan.ts` show scraping setup
- Colorado resorts show Liftie integration examples
