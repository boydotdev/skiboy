import type { WeatherData, ForecastPeriod, SnowTiming } from '../types';
import type { WeatherSourceId } from '../config';

interface OpenMeteoResponse {
  current: {
    temperature_2m: number;
    wind_speed_10m: number;
    snowfall: number;
    precipitation: number;
    weather_code: number;
  };
  hourly: {
    time: string[];
    temperature_2m: number[];
    snowfall: number[];
    snow_depth: number[];
    wind_speed_10m: number[];
    wind_gusts_10m: number[];
    precipitation: number[];
    precipitation_probability: number[];
    weather_code: number[];
    visibility: number[];
    cloud_cover: number[];
  };
}

function calculateSnowTiming(
  hourlyTimes: Date[],
  snowfallData: number[],
  now: Date,
  hoursAhead: number
): SnowTiming {
  let startsIn: number | null = null;
  let peakHour: number | null = null;
  let peakIntensity = 0;
  let duration = 0;

  snowfallData.forEach((snow, index) => {
    const time = hourlyTimes[index];
    const hoursFromNow = (time.getTime() - now.getTime()) / (1000 * 60 * 60);

    if (hoursFromNow > 0 && hoursFromNow <= hoursAhead && snow > 0) {
      // First snow occurrence
      if (startsIn === null) {
        startsIn = Math.round(hoursFromNow);
      }
      // Track peak intensity
      if (snow > peakIntensity) {
        peakIntensity = snow;
        peakHour = Math.round(hoursFromNow);
      }
      duration++;
    }
  });

  return { startsIn, peakHour, peakIntensity, duration };
}

function calculateForecastPeriod(
  hourlyTimes: Date[],
  data: OpenMeteoResponse,
  now: Date,
  hoursAhead: number
): ForecastPeriod {
  const temps: number[] = [];
  const winds: number[] = [];
  const gusts: number[] = [];
  const weatherCodes: number[] = [];
  const precipProbs: number[] = [];
  const visibilities: number[] = [];
  const cloudCovers: number[] = [];
  let totalSnowfall = 0;

  data.hourly.snowfall.forEach((snow, index) => {
    const time = hourlyTimes[index];
    const hoursFromNow = (time.getTime() - now.getTime()) / (1000 * 60 * 60);

    if (hoursFromNow > 0 && hoursFromNow <= hoursAhead) {
      totalSnowfall += snow || 0;
      temps.push(data.hourly.temperature_2m[index] || 0);
      winds.push(data.hourly.wind_speed_10m[index] || 0);
      gusts.push(data.hourly.wind_gusts_10m?.[index] || 0);
      precipProbs.push(data.hourly.precipitation_probability?.[index] || 0);
      visibilities.push(data.hourly.visibility?.[index] || 10000);
      cloudCovers.push(data.hourly.cloud_cover?.[index] || 0);
      if (data.hourly.weather_code?.[index] !== undefined) {
        weatherCodes.push(data.hourly.weather_code[index]);
      }
    }
  });

  // Find dominant weather code (most severe/interesting)
  const dominantWeatherCode = weatherCodes.length > 0
    ? weatherCodes.reduce((a, b) => (b > a ? b : a), 0)
    : 0;

  const snowTiming = calculateSnowTiming(hourlyTimes, data.hourly.snowfall, now, hoursAhead);

  return {
    avgTemperature: temps.length > 0 ? temps.reduce((a, b) => a + b, 0) / temps.length : 0,
    maxWindSpeed: winds.length > 0 ? Math.max(...winds) : 0,
    maxWindGust: gusts.length > 0 ? Math.max(...gusts) : 0,
    totalSnowfall,
    dominantWeatherCode,
    avgPrecipProbability: precipProbs.length > 0 ? precipProbs.reduce((a, b) => a + b, 0) / precipProbs.length : 0,
    minVisibility: visibilities.length > 0 ? Math.min(...visibilities) : 10000,
    avgCloudCover: cloudCovers.length > 0 ? cloudCovers.reduce((a, b) => a + b, 0) / cloudCovers.length : 0,
    snowTiming,
  };
}

export async function fetchWeatherData(
  latitude: number,
  longitude: number,
  source: WeatherSourceId = 'open-meteo'
): Promise<WeatherData> {
  // Fetch from backend API (which handles caching)
  const params = new URLSearchParams({
    lat: latitude.toString(),
    lng: longitude.toString(),
    source,
  });

  const response = await fetch(`/api/weather?${params}`);

  if (!response.ok) {
    throw new Error(`Weather API error: ${response.status}`);
  }

  const data: OpenMeteoResponse = await response.json();

  // Calculate snowfall for last 12, 24, 48, and 168 hours (7 days)
  const now = new Date();
  const hourlyTimes = data.hourly.time.map(t => new Date(t));

  let snowfall12h = 0;
  let snowfall24h = 0;
  let snowfall48h = 0;
  let snowfall7d = 0;

  data.hourly.snowfall.forEach((snow, index) => {
    const time = hourlyTimes[index];
    const hoursAgo = (now.getTime() - time.getTime()) / (1000 * 60 * 60);

    if (hoursAgo >= 0 && hoursAgo <= 12) {
      snowfall12h += snow || 0;
    }
    if (hoursAgo >= 0 && hoursAgo <= 24) {
      snowfall24h += snow || 0;
    }
    if (hoursAgo >= 0 && hoursAgo <= 48) {
      snowfall48h += snow || 0;
    }
    if (hoursAgo >= 0 && hoursAgo <= 168) {
      snowfall7d += snow || 0;
    }
  });

  // Calculate forecast periods
  const forecast24h = calculateForecastPeriod(hourlyTimes, data, now, 24);
  const forecast48h = calculateForecastPeriod(hourlyTimes, data, now, 48);
  const forecast72h = calculateForecastPeriod(hourlyTimes, data, now, 72);

  // Get the most recent snow depth value (find closest to now)
  let currentSnowDepth = 0;
  if (data.hourly.snow_depth && data.hourly.snow_depth.length > 0) {
    // Find the hourly entry closest to now
    let closestIndex = 0;
    let closestDiff = Infinity;
    hourlyTimes.forEach((time, index) => {
      const diff = Math.abs(time.getTime() - now.getTime());
      if (diff < closestDiff) {
        closestDiff = diff;
        closestIndex = index;
      }
    });
    currentSnowDepth = data.hourly.snow_depth[closestIndex] || 0;
  }

  const result: WeatherData = {
    current: {
      temperature: data.current.temperature_2m,
      windSpeed: data.current.wind_speed_10m,
      snowfall: data.current.snowfall,
      precipitation: data.current.precipitation,
      weatherCode: data.current.weather_code,
    },
    hourly: {
      time: data.hourly.time,
      temperature: data.hourly.temperature_2m,
      snowfall: data.hourly.snowfall,
      snowDepth: data.hourly.snow_depth,
      windSpeed: data.hourly.wind_speed_10m,
      windGusts: data.hourly.wind_gusts_10m || [],
      precipitation: data.hourly.precipitation,
      precipitationProbability: data.hourly.precipitation_probability || [],
      weatherCode: data.hourly.weather_code || [],
      visibility: data.hourly.visibility || [],
      cloudCover: data.hourly.cloud_cover || [],
    },
    snowfall12h,
    snowfall24h,
    snowfall48h,
    snowfall7d,
    currentSnowDepth,
    forecast24h,
    forecast48h,
    forecast72h,
  };

  return result;
}

// Weather code descriptions
export function getWeatherDescription(code: number): string {
  const descriptions: Record<number, string> = {
    0: 'Clear sky',
    1: 'Mainly clear',
    2: 'Partly cloudy',
    3: 'Overcast',
    45: 'Foggy',
    48: 'Depositing rime fog',
    51: 'Light drizzle',
    53: 'Moderate drizzle',
    55: 'Dense drizzle',
    61: 'Slight rain',
    63: 'Moderate rain',
    65: 'Heavy rain',
    66: 'Light freezing rain',
    67: 'Heavy freezing rain',
    71: 'Slight snow',
    73: 'Moderate snow',
    75: 'Heavy snow',
    77: 'Snow grains',
    80: 'Slight rain showers',
    81: 'Moderate rain showers',
    82: 'Violent rain showers',
    85: 'Slight snow showers',
    86: 'Heavy snow showers',
    95: 'Thunderstorm',
    96: 'Thunderstorm with slight hail',
    99: 'Thunderstorm with heavy hail',
  };
  return descriptions[code] || 'Unknown';
}

export function getWeatherEmoji(code: number): string {
  if (code === 0) return '☀️';
  if (code <= 3) return '⛅';
  if (code <= 48) return '🌫️';
  if (code <= 55) return '🌧️';
  if (code <= 65) return '🌧️';
  if (code <= 67) return '🌨️';
  if (code <= 77) return '❄️';
  if (code <= 82) return '🌧️';
  if (code <= 86) return '🌨️';
  return '⛈️';
}

// Format hours from now as a local time string (e.g., "3pm", "11am")
function formatFutureTime(hoursFromNow: number): string {
  const future = new Date(Date.now() + hoursFromNow * 60 * 60 * 1000);
  return future.toLocaleTimeString('en-US', {
    hour: 'numeric',
    hour12: true
  }).toLowerCase();
}

// Generate a natural language weather narrative for forecast periods
export function generateForecastNarrative(
  forecast: ForecastPeriod,
  isImperial: boolean
): string {
  const parts: string[] = [];
  const { snowTiming, totalSnowfall, maxWindGust, avgPrecipProbability, minVisibility } = forecast;

  // Snow timing narrative (primary focus for ski conditions)
  if (totalSnowfall > 0 && snowTiming.startsIn !== null) {
    const snowAmount = isImperial
      ? `${(totalSnowfall / 2.54).toFixed(1)}"`
      : `${totalSnowfall.toFixed(0)}cm`;

    if (snowTiming.startsIn <= 1) {
      parts.push(`Snow arriving soon, ${snowAmount} expected`);
    } else {
      const startTime = formatFutureTime(snowTiming.startsIn);
      parts.push(`Snow starting around ${startTime}, ${snowAmount} expected`);
    }

    // Add duration info for longer snow events
    if (snowTiming.duration >= 6) {
      parts.push(`${snowTiming.duration}h of snowfall`);
    }
  } else if (avgPrecipProbability > 50) {
    parts.push(`${Math.round(avgPrecipProbability)}% chance of precipitation`);
  } else {
    parts.push('Dry conditions expected');
  }

  // Wind conditions (important for lift operations)
  if (maxWindGust > 60) {
    const gustSpeed = isImperial
      ? `${Math.round(maxWindGust * 0.621)}mph`
      : `${Math.round(maxWindGust)}km/h`;
    parts.push(`Strong gusts to ${gustSpeed}`);
  } else if (maxWindGust > 40) {
    parts.push('Moderate winds');
  }

  // Visibility warnings
  if (minVisibility < 500) {
    parts.push('Poor visibility');
  } else if (minVisibility < 1000) {
    parts.push('Reduced visibility');
  }

  return parts.join('. ') + '.';
}
