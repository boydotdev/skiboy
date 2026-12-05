// Main Express server entry point

import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { getResorts } from './resorts.js';

// Import modular components
import {
  weatherCache,
  liftieCache,
  scrapeCache,
  webcamCache,
} from './utils/cache.js';
import { fetchWeatherCached, delay } from './services/weather.js';
import { fetchLiftStatus } from './services/liftStatus.js';
import { processWeatherData } from './utils/weatherProcessing.js';
import { createApiRoutes, createHealthRoute } from './routes/api.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

// Region-aware configuration
const REGION = process.env.REGION || 'japan';
const TIMEZONE = process.env.TIMEZONE || 'Asia/Tokyo';
const APP_NAME = process.env.APP_NAME || 'SkiConditionsApp';

// Get resorts for this region
const resorts = getResorts(REGION);
console.log(`Loaded ${resorts.length} resorts for region: ${REGION}`);

// Refresh interval
const REFRESH_INTERVAL_MS = 5 * 60 * 1000; // Refresh every 5 minutes

// Pre-computed conditions for all resorts (the main cache clients will use)
let allConditions = {
  resorts: {},
  lastUpdated: null,
  region: REGION,
  initialLoadComplete: false, // Track whether first data fetch has completed
};

// Track refresh state to prevent race conditions
let refreshInProgress = false;
let pendingRefreshPromise = null;

// Batch processing configuration
const BATCH_SIZE = 2; // Process 2 resorts at a time (reduced to avoid rate limits)
const BATCH_DELAY_MS = 2000; // Wait 2s between batches (increased to avoid rate limits)

// Background refresh logic
async function refreshAllConditions(source = 'open-meteo') {
  // If refresh is already in progress, return the existing promise
  if (refreshInProgress) {
    return pendingRefreshPromise;
  }

  refreshInProgress = true;

  // Create and store the promise
  pendingRefreshPromise = (async () => {
    try {
      console.log(`[${new Date().toISOString()}] Refreshing conditions for ${resorts.length} resorts (source: ${source})...`);

      const results = {};
      let successCount = 0;
      let errorCount = 0;

      // Process resorts in batches to avoid rate limiting
      for (let i = 0; i < resorts.length; i += BATCH_SIZE) {
        const batch = resorts.slice(i, i + BATCH_SIZE);

        await Promise.all(
          batch.map(async (resort) => {
            try {
              const [rawWeather, liftStatus] = await Promise.all([
                fetchWeatherCached(resort.latitude, resort.longitude, source, { timezone: TIMEZONE, appName: APP_NAME }),
                fetchLiftStatus(resort, APP_NAME),
              ]);

              const weather = processWeatherData(rawWeather);

              results[resort.id] = {
                weather,
                liftStatus,
                error: null,
              };
              successCount++;
            } catch (error) {
              console.error(`Error fetching data for ${resort.name}:`, error.message);

              // Try to preserve previous data if available
              const previousData = allConditions.resorts[resort.id];
              if (previousData && previousData.weather) {
                results[resort.id] = {
                  ...previousData,
                  error: null, // Don't show error to user if we have cached data
                  _stale: true,
                };
                console.log(`Using cached data for ${resort.name}`);
              } else {
                results[resort.id] = {
                  weather: null,
                  liftStatus: null,
                  error: null, // Don't propagate error to frontend - just show loading state
                };
              }
              errorCount++;
            }
          })
        );

        // Add delay between batches (but not after the last batch)
        if (i + BATCH_SIZE < resorts.length) {
          await delay(BATCH_DELAY_MS);
        }
      }

      allConditions = {
        resorts: results,
        lastUpdated: new Date().toISOString(),
        region: REGION,
        source,
        initialLoadComplete: true, // Mark that we have data now
      };

      console.log(`[${new Date().toISOString()}] Refresh complete. Success: ${successCount}, Errors: ${errorCount}`);
    } finally {
      refreshInProgress = false;
      pendingRefreshPromise = null;
    }
  })();

  return pendingRefreshPromise;
}

// Getter function for allConditions (for route handlers)
function getAllConditions() {
  return allConditions;
}

// Start background refresh loop
function startBackgroundRefresh() {
  // Initial fetch
  (async () => {
    try {
      await refreshAllConditions();
    } catch (error) {
      console.error('Initial background refresh failed:', error);
    }
  })();

  // Schedule periodic refresh
  setInterval(async () => {
    try {
      await refreshAllConditions();
    } catch (error) {
      console.error('Background refresh failed:', error);
    }
  }, REFRESH_INTERVAL_MS);

  console.log(`Background refresh scheduled every ${REFRESH_INTERVAL_MS / 1000} seconds`);
}

// Setup API routes
createApiRoutes(app, {
  appName: APP_NAME,
  timezone: TIMEZONE,
  getAllConditions,
  refreshAllConditions,
});

// Setup health route
createHealthRoute(app, {
  region: REGION,
  resorts,
  timezone: TIMEZONE,
  appName: APP_NAME,
  getAllConditions,
  caches: {
    weatherCache,
    liftieCache,
    scrapeCache,
    webcamCache,
  },
});

// Serve static files from the dist folder in production
const distPath = path.join(__dirname, '..', 'dist');
app.use(express.static(distPath));

// SPA fallback - serve index.html for all non-API, non-asset routes
app.get('*', (req, res) => {
  if (req.path.startsWith('/assets/') || req.path.startsWith('/trail-maps/')) {
    return res.status(404).send('Not found');
  }
  res.sendFile(path.join(distPath, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Region: ${REGION}`);
  console.log(`Timezone: ${TIMEZONE}`);
  console.log(`App Name: ${APP_NAME}`);
  console.log(`Resorts: ${resorts.length}`);

  // Start background refresh after server is listening
  startBackgroundRefresh();
});
