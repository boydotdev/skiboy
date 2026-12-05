// Lift status services - Liftie API and web scraping

import fetch from 'node-fetch';
import {
  liftieCache,
  scrapeCache,
  isCacheValid,
  LIFTIE_CACHE_TTL_MS,
  SCRAPE_CACHE_TTL_MS,
} from '../utils/cache.js';

// Scrape URLs for Japan resorts
export const SCRAPE_URLS = {
  rusutsu: 'https://rusutsu.com/en/lift-and-trail-status/',
  kiroro: 'https://www.kiroro.co.jp/snowworld/',
};

// Fetch from Liftie API
export async function fetchLiftieStatus(resortId, appName = 'SkiConditionsApp') {
  const cacheKey = `liftie:${resortId}`;
  const cached = liftieCache.get(cacheKey);

  if (isCacheValid(cached, LIFTIE_CACHE_TTL_MS)) {
    return cached.data;
  }

  const liftieUrl = `https://liftie.info/api/resort/${resortId}`;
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

  const lifts = {};
  for (const [name, status] of Object.entries(data.lifts.status)) {
    lifts[name] = status;
  }

  const result = {
    open: data.lifts.stats.open,
    closed: data.lifts.stats.closed,
    hold: data.lifts.stats.hold,
    total: data.lifts.stats.open + data.lifts.stats.closed + data.lifts.stats.hold + data.lifts.stats.scheduled,
    percentage: data.lifts.stats.percentage.open,
    lifts,
    lastUpdated: data.timestamp.lifts,
  };

  liftieCache.set(cacheKey, { data: result, timestamp: Date.now() });
  return result;
}

// Parse Rusutsu lift status from HTML
function parseRusutsuStatus(html) {
  const lifts = {};
  let open = 0;
  let closed = 0;

  const liftPattern = /<tr[^>]*>.*?<td[^>]*>([^<]+)<\/td>.*?<td[^>]*class="[^"]*?(open|close|closed)[^"]*?"[^>]*>/gi;
  let match;

  while ((match = liftPattern.exec(html)) !== null) {
    const liftName = match[1].trim();
    const status = match[2].toLowerCase();

    if (liftName && !liftName.includes('Course')) {
      const liftStatus = status === 'open' ? 'open' : 'closed';
      lifts[liftName] = liftStatus;
      if (liftStatus === 'open') open++;
      else closed++;
    }
  }

  const iconPattern = /class="lift-name"[^>]*>([^<]+)<.*?class="status-(open|closed|close)"/gi;
  while ((match = iconPattern.exec(html)) !== null) {
    const liftName = match[1].trim();
    const status = match[2].toLowerCase();

    if (liftName && !lifts[liftName]) {
      const liftStatus = status === 'open' ? 'open' : 'closed';
      lifts[liftName] = liftStatus;
      if (liftStatus === 'open') open++;
      else closed++;
    }
  }

  const total = open + closed;
  return {
    open,
    closed,
    hold: 0,
    total,
    percentage: total > 0 ? Math.round((open / total) * 100) : 0,
    lifts,
  };
}

// Parse Kiroro lift status from HTML
function parseKiroroStatus(html) {
  const lifts = {};
  let open = 0;
  let closed = 0;

  const liftPattern = /([A-Za-z0-9\s]+(?:Gondola|Lift|Chair|Express))[^○×]*([○×])/gi;
  let match;

  while ((match = liftPattern.exec(html)) !== null) {
    const liftName = match[1].trim();
    const status = match[2];

    const liftStatus = status === '○' ? 'open' : 'closed';
    lifts[liftName] = liftStatus;
    if (liftStatus === 'open') open++;
    else closed++;
  }

  const total = open + closed;
  return {
    open,
    closed,
    hold: 0,
    total,
    percentage: total > 0 ? Math.round((open / total) * 100) : 0,
    lifts,
  };
}

// Scrape resort status from website
export async function scrapeResortStatus(resortId) {
  const cacheKey = `scrape:${resortId}`;
  const cached = scrapeCache.get(cacheKey);

  if (isCacheValid(cached, SCRAPE_CACHE_TTL_MS)) {
    return cached.data;
  }

  const targetUrl = SCRAPE_URLS[resortId];
  if (!targetUrl) return null;

  const response = await fetch(targetUrl, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.5',
    },
    redirect: 'follow',
  });

  if (!response.ok) {
    throw new Error(`Scrape error: ${response.status}`);
  }

  const html = await response.text();
  let result = null;

  if (resortId === 'rusutsu') {
    result = parseRusutsuStatus(html);
  } else if (resortId === 'kiroro') {
    result = parseKiroroStatus(html);
  }

  if (result) {
    scrapeCache.set(cacheKey, { data: result, timestamp: Date.now() });
  }

  return result;
}

// Fetch lift status for a resort (dispatches to correct method)
export async function fetchLiftStatus(resort, appName = 'SkiConditionsApp') {
  if (!resort.liftStatusType) {
    return null;
  }

  try {
    if (resort.liftStatusType === 'liftie') {
      const liftieId = resort.liftieId || resort.id;
      return await fetchLiftieStatus(liftieId, appName);
    } else if (resort.liftStatusType === 'scrape') {
      return await scrapeResortStatus(resort.id);
    }
  } catch (error) {
    console.error(`Failed to fetch lift status for ${resort.name}:`, error.message);
  }

  return null;
}
