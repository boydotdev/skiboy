// API route handlers

import fetch from 'node-fetch';
import {
  liftieCache,
  scrapeCache,
  webcamCache,
  LIFTIE_CACHE_TTL_MS,
  SCRAPE_CACHE_TTL_MS,
  WEBCAM_CACHE_TTL_MS,
} from '../utils/cache.js';
import { fetchWeatherCached, WEATHER_SOURCES } from '../services/weather.js';
import { SCRAPE_URLS } from '../services/liftStatus.js';

// Create API routes
export function createApiRoutes(app, config) {
  const { appName, timezone, getAllConditions, refreshAllConditions } = config;

  // Main conditions endpoint - returns all pre-computed data
  app.get('/api/conditions', async (req, res) => {
    const { source } = req.query;
    const allConditions = getAllConditions();

    // If a different source is requested, trigger background refresh but return immediately
    // This is stale-while-revalidate: return cached data now, refresh in background
    if (source && source !== allConditions.source && WEATHER_SOURCES.includes(source)) {
      // Fire and forget - don't await
      refreshAllConditions(source).catch(error => {
        console.error('Background refresh failed:', error);
      });
    }

    res.json(getAllConditions());
  });

  // Legacy weather endpoint (for backwards compatibility)
  app.get('/api/weather', async (req, res) => {
    try {
      const { lat, lng, source = 'open-meteo' } = req.query;

      if (!lat || !lng) {
        return res.status(400).json({ error: 'Missing lat or lng query parameters' });
      }

      const latitude = parseFloat(lat);
      const longitude = parseFloat(lng);

      if (isNaN(latitude) || isNaN(longitude)) {
        return res.status(400).json({ error: 'Invalid lat or lng values' });
      }

      if (!WEATHER_SOURCES.includes(source)) {
        return res.status(400).json({
          error: `Invalid source. Supported: ${WEATHER_SOURCES.join(', ')}`
        });
      }

      const data = await fetchWeatherCached(latitude, longitude, source, { timezone, appName });
      res.json(data);
    } catch (error) {
      console.error('Weather API error:', error);
      res.status(500).json({ error: 'Failed to fetch weather data', source: req.query.source || 'open-meteo' });
    }
  });

  // Get available weather sources
  app.get('/api/weather/sources', (req, res) => {
    res.json({
      sources: WEATHER_SOURCES,
      default: 'open-meteo',
      descriptions: {
        'open-meteo': 'Open-Meteo - High resolution global weather data (free, no API key)',
        'noaa': 'NOAA/NWS - US National Weather Service data (free, reliable for 3-4 days)',
      }
    });
  });

  // Liftie API proxy (for backwards compatibility)
  app.get('/api/liftie/*', async (req, res) => {
    try {
      const liftiePath = req.path.replace(/^\/api\/liftie/, '');
      const cacheKey = `liftie-raw:${liftiePath}`;

      const cached = liftieCache.get(cacheKey);
      if (cached && (Date.now() - cached.timestamp) < LIFTIE_CACHE_TTL_MS) {
        return res.json(cached.data);
      }

      const liftieUrl = `https://liftie.info/api${liftiePath}`;
      const response = await fetch(liftieUrl, {
        headers: {
          'User-Agent': `${appName}/1.0`,
          'Accept': 'application/json',
        }
      });

      if (!response.ok) {
        throw new Error(`Liftie API error: ${response.status}`);
      }

      const data = await response.json();

      liftieCache.set(cacheKey, {
        data,
        timestamp: Date.now(),
      });

      res.json(data);
    } catch (error) {
      console.error('Liftie API proxy error:', error);
      res.status(500).json({ error: 'Failed to fetch lift status' });
    }
  });

  // Scrape endpoint (for backwards compatibility)
  app.get('/api/scrape/:resortId', async (req, res) => {
    try {
      const { resortId } = req.params;
      const targetUrl = SCRAPE_URLS[resortId];

      if (!targetUrl) {
        return res.status(404).json({ error: `Unknown resort: ${resortId}` });
      }

      const cacheKey = `scrape-raw:${resortId}`;
      const cached = scrapeCache.get(cacheKey);
      if (cached && (Date.now() - cached.timestamp) < SCRAPE_CACHE_TTL_MS) {
        res.set('Content-Type', 'text/html');
        return res.send(cached.data);
      }

      const response = await fetch(targetUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
        },
        redirect: 'follow',
      });

      if (!response.ok) {
        throw new Error(`Scrape error: ${response.status} from ${response.url}`);
      }

      const html = await response.text();

      scrapeCache.set(cacheKey, {
        data: html,
        timestamp: Date.now(),
      });

      res.set('Content-Type', 'text/html');
      res.send(html);
    } catch (error) {
      console.error('Scrape proxy error:', error);
      res.status(500).json({ error: 'Failed to scrape resort' });
    }
  });

  // Webcam image proxy (bypasses hotlink protection)
  const ALLOWED_WEBCAM_DOMAINS = [
    'webcams.opensnow.com',
    'www.opensnow.com',
  ];

  app.get('/api/webcam', async (req, res) => {
    try {
      const { url } = req.query;

      if (!url) {
        return res.status(400).json({ error: 'Missing url parameter' });
      }

      // Validate URL
      let parsedUrl;
      try {
        parsedUrl = new URL(url);
      } catch {
        return res.status(400).json({ error: 'Invalid URL' });
      }

      // Security: only allow whitelisted domains
      if (!ALLOWED_WEBCAM_DOMAINS.includes(parsedUrl.hostname)) {
        return res.status(403).json({
          error: 'Domain not allowed',
          allowed: ALLOWED_WEBCAM_DOMAINS
        });
      }

      // Check cache
      const cacheKey = `webcam:${url}`;
      const cached = webcamCache.get(cacheKey);
      if (cached && (Date.now() - cached.timestamp) < WEBCAM_CACHE_TTL_MS) {
        res.set('Content-Type', cached.contentType);
        res.set('Cache-Control', 'public, max-age=300'); // Browser cache 5 min
        return res.send(cached.data);
      }

      // Fetch image from source
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Accept': 'image/webp,image/apng,image/*,*/*;q=0.8',
        },
        timeout: 10000,
      });

      if (!response.ok) {
        throw new Error(`Webcam fetch error: ${response.status}`);
      }

      const contentType = response.headers.get('content-type') || 'image/jpeg';
      const buffer = await response.buffer();

      // Cache the image
      webcamCache.set(cacheKey, {
        data: buffer,
        contentType,
        timestamp: Date.now(),
      });

      res.set('Content-Type', contentType);
      res.set('Cache-Control', 'public, max-age=300');
      res.send(buffer);
    } catch (error) {
      console.error('Webcam proxy error:', error);
      res.status(500).json({ error: 'Failed to fetch webcam image' });
    }
  });
}

// Create health check route
export function createHealthRoute(app, config) {
  const { region, resorts, timezone, appName, getAllConditions } = config;
  const {
    weatherCache,
    liftieCache,
    scrapeCache,
    webcamCache: healthWebcamCache,
  } = config.caches;

  app.get('/health', (req, res) => {
    const allConditions = getAllConditions();
    res.json({
      status: 'ok',
      region: region,
      resortsCount: resorts.length,
      conditionsLastUpdated: allConditions.lastUpdated,
      weatherCacheSize: weatherCache.size,
      liftieCacheSize: liftieCache.size,
      scrapeCacheSize: scrapeCache.size,
      webcamCacheSize: healthWebcamCache?.size || 0,
      timezone: timezone,
      appName: appName,
    });
  });
}
