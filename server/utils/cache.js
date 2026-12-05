// LRU Cache implementation and caching utilities

// Cache configuration (exported for use by other modules)
export const WEATHER_CACHE_TTL_MS = 20 * 60 * 1000; // 20 minutes (increased to reduce API calls)
export const LIFTIE_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes for lift status
export const SCRAPE_CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
export const NOAA_GRID_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours for grid lookups
export const WEBCAM_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes for webcam images

// LRU Cache implementation to prevent unbounded memory growth
export function createLRUCache(maxSize = 500) {
  const cache = new Map();
  return {
    get(key) {
      const entry = cache.get(key);
      if (entry) {
        // Move to end (most recently used)
        cache.delete(key);
        cache.set(key, entry);
      }
      return entry;
    },
    set(key, value) {
      if (cache.has(key)) cache.delete(key);
      cache.set(key, value);
      // Evict oldest if over limit
      if (cache.size > maxSize) {
        const firstKey = cache.keys().next().value;
        cache.delete(firstKey);
      }
    },
    get size() { return cache.size; }
  };
}

// Helper function to check if cache entry is still valid
export function isCacheValid(cacheEntry, ttl = WEATHER_CACHE_TTL_MS) {
  if (!cacheEntry) return false;
  const age = Date.now() - cacheEntry.timestamp;
  return age < ttl;
}

// Helper function to create cache key from rounded coordinates
export function getCacheKey(lat, lng, source = 'open-meteo') {
  const roundedLat = Math.round(lat * 100) / 100;
  const roundedLng = Math.round(lng * 100) / 100;
  return `${source}:${roundedLat},${roundedLng}`;
}

// In-memory caches with LRU eviction (shared instances)
export const weatherCache = createLRUCache(500);
export const noaaGridCache = createLRUCache(500);
export const liftieCache = createLRUCache(500);
export const scrapeCache = createLRUCache(500);
export const webcamCache = createLRUCache(200); // Smaller cache for binary image data
