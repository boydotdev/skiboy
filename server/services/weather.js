// Weather API services - Open-Meteo and NOAA

import fetch from 'node-fetch';
import {
  weatherCache,
  noaaGridCache,
  isCacheValid,
  getCacheKey,
  WEATHER_CACHE_TTL_MS,
  NOAA_GRID_CACHE_TTL_MS,
} from '../utils/cache.js';

// Supported weather sources
export const WEATHER_SOURCES = ['open-meteo', 'noaa'];

// Helper for delay
export const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Map NOAA weather icon to WMO weather code
function noaaIconToWmoCode(icon) {
  if (!icon) return 0;
  const iconName = icon.split('/').pop()?.split('?')[0]?.replace(',', '') || '';

  if (iconName.includes('snow') || iconName.includes('blizzard')) return 73;
  if (iconName.includes('rain_snow') || iconName.includes('sleet')) return 77;
  if (iconName.includes('fzra') || iconName.includes('rain_fzra')) return 66;
  if (iconName.includes('rain') || iconName.includes('showers')) return 61;
  if (iconName.includes('tsra') || iconName.includes('thunder')) return 95;
  if (iconName.includes('fog')) return 45;
  if (iconName.includes('ovc')) return 3;
  if (iconName.includes('bkn')) return 3;
  if (iconName.includes('sct')) return 2;
  if (iconName.includes('few')) return 1;
  if (iconName.includes('skc') || iconName.includes('hot') || iconName.includes('cold')) return 0;
  return 0;
}

// Fetch NOAA grid point info (cached for 24h since grids don't change)
async function getNoaaGridInfo(lat, lng, appName) {
  const gridKey = `${Math.round(lat * 100) / 100},${Math.round(lng * 100) / 100}`;
  const cached = noaaGridCache.get(gridKey);

  if (isCacheValid(cached, NOAA_GRID_CACHE_TTL_MS)) {
    return cached.data;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);

  try {
    const response = await fetch(`https://api.weather.gov/points/${lat},${lng}`, {
      headers: { 'User-Agent': `${appName}/1.0 (contact@example.com)` },
      signal: controller.signal
    });

    if (!response.ok) {
      throw new Error(`NOAA points API error: ${response.status}`);
    }

    const data = await response.json();
    const gridInfo = {
      office: data.properties.gridId,
      gridX: data.properties.gridX,
      gridY: data.properties.gridY,
      forecastHourlyUrl: data.properties.forecastHourly,
      forecastGridDataUrl: data.properties.forecastGridData,
    };

    noaaGridCache.set(gridKey, { data: gridInfo, timestamp: Date.now() });
    return gridInfo;
  } finally {
    clearTimeout(timeout);
  }
}

// Fetch from NOAA/NWS API
async function fetchNoaaWeather(lat, lng, appName) {
  const gridInfo = await getNoaaGridInfo(lat, lng, appName);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);

  try {
    const hourlyResponse = await fetch(gridInfo.forecastHourlyUrl, {
      headers: { 'User-Agent': `${appName}/1.0 (contact@example.com)` },
      signal: controller.signal
    });

    if (!hourlyResponse.ok) {
      throw new Error(`NOAA hourly forecast API error: ${hourlyResponse.status}`);
    }

    const hourlyData = await hourlyResponse.json();
    const periods = hourlyData.properties.periods || [];

    const times = [];
    const temperatures = [];
    const snowfalls = [];
    const snowDepths = [];
    const windSpeeds = [];
    const windGusts = [];
    const precipitations = [];
    const precipProbs = [];
    const weatherCodes = [];
    const visibilities = [];
    const cloudCovers = [];

    for (const period of periods) {
      const time = new Date(period.startTime);
      times.push(time.toISOString());

      const tempC = period.temperatureUnit === 'F'
        ? (period.temperature - 32) * 5 / 9
        : period.temperature;
      temperatures.push(tempC);

      const windValue = parseInt(period.windSpeed) || 0;
      const windKmh = period.windSpeed?.includes('mph') ? windValue * 1.60934 : windValue;
      windSpeeds.push(windKmh);
      windGusts.push(windKmh * 1.3);

      weatherCodes.push(noaaIconToWmoCode(period.icon));

      const precipProb = period.probabilityOfPrecipitation?.value || 0;
      precipProbs.push(precipProb);

      const shortForecast = (period.shortForecast || '').toLowerCase();
      let snowfall = 0;
      if ((shortForecast.includes('snow') || shortForecast.includes('flurr')) && precipProb > 0) {
        if (shortForecast.includes('heavy')) snowfall = 3;
        else if (shortForecast.includes('light') || shortForecast.includes('flurr')) snowfall = 0.5;
        else snowfall = 1.5;
        snowfall *= (precipProb / 100);
      }
      snowfalls.push(snowfall);
      snowDepths.push(0);

      let precip = 0;
      if (precipProb > 0 && (shortForecast.includes('rain') || shortForecast.includes('shower'))) {
        if (shortForecast.includes('heavy')) precip = 5;
        else if (shortForecast.includes('light')) precip = 0.5;
        else precip = 2;
        precip *= (precipProb / 100);
      }
      precipitations.push(precip);

      if (shortForecast.includes('fog')) visibilities.push(500);
      else if (shortForecast.includes('haz')) visibilities.push(2000);
      else visibilities.push(10000);

      if (shortForecast.includes('cloudy') || shortForecast.includes('overcast')) cloudCovers.push(80);
      else if (shortForecast.includes('partly')) cloudCovers.push(50);
      else if (shortForecast.includes('mostly sunny') || shortForecast.includes('mostly clear')) cloudCovers.push(20);
      else cloudCovers.push(0);
    }

    const currentPeriod = periods[0] || {};
    const currentTempC = currentPeriod.temperatureUnit === 'F'
      ? (currentPeriod.temperature - 32) * 5 / 9
      : currentPeriod.temperature;
    const currentWindKmh = parseInt(currentPeriod.windSpeed) || 0;

    return {
      current: {
        temperature_2m: currentTempC,
        wind_speed_10m: currentPeriod.windSpeed?.includes('mph') ? currentWindKmh * 1.60934 : currentWindKmh,
        snowfall: snowfalls[0] || 0,
        precipitation: precipitations[0] || 0,
        weather_code: weatherCodes[0] || 0,
      },
      hourly: {
        time: times,
        temperature_2m: temperatures,
        snowfall: snowfalls,
        snow_depth: snowDepths,
        wind_speed_10m: windSpeeds,
        wind_gusts_10m: windGusts,
        precipitation: precipitations,
        precipitation_probability: precipProbs,
        weather_code: weatherCodes,
        visibility: visibilities,
        cloud_cover: cloudCovers,
      },
      _source: 'noaa',
      _gridInfo: gridInfo,
    };
  } finally {
    clearTimeout(timeout);
  }
}

// Fetch from Open-Meteo API (no retries on 429 - use cached data instead)
async function fetchOpenMeteoWeather(lat, lng, timezone) {
  const params = new URLSearchParams({
    latitude: lat.toString(),
    longitude: lng.toString(),
    current: 'temperature_2m,wind_speed_10m,snowfall,precipitation,weather_code',
    hourly: 'temperature_2m,snowfall,snow_depth,wind_speed_10m,wind_gusts_10m,precipitation,precipitation_probability,weather_code,visibility,cloud_cover',
    past_days: '7',
    forecast_days: '7',
    timezone: timezone,
  });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);

  try {
    const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, {
      signal: controller.signal
    });

    if (response.status === 429) {
      // Rate limited - throw immediately to use cached data
      clearTimeout(timeout);
      throw new Error('Rate limited (429)');
    }

    if (!response.ok) {
      clearTimeout(timeout);
      throw new Error(`Open-Meteo API error: ${response.status}`);
    }

    const data = await response.json();
    data._source = 'open-meteo';
    clearTimeout(timeout);
    return data;
  } catch (error) {
    clearTimeout(timeout);
    throw error;
  }
}

// Fetch weather with caching
export async function fetchWeatherCached(lat, lng, source = 'open-meteo', config = {}) {
  const { timezone = 'Asia/Tokyo', appName = 'SkiConditionsApp' } = config;

  const cacheKey = getCacheKey(lat, lng, source);
  const cachedEntry = weatherCache.get(cacheKey);

  if (isCacheValid(cachedEntry, WEATHER_CACHE_TTL_MS)) {
    return cachedEntry.data;
  }

  let data;
  if (source === 'noaa') {
    data = await fetchNoaaWeather(lat, lng, appName);
  } else {
    data = await fetchOpenMeteoWeather(lat, lng, timezone);
  }

  weatherCache.set(cacheKey, {
    data,
    timestamp: Date.now(),
  });

  return data;
}
