// Weather data processing utilities (moved from client-side)

function calculateSnowTiming(hourlyTimes, snowfallData, now, hoursAhead) {
  let startsIn = null;
  let peakHour = null;
  let peakIntensity = 0;
  let duration = 0;

  snowfallData.forEach((snow, index) => {
    const time = hourlyTimes[index];
    const hoursFromNow = (time.getTime() - now.getTime()) / (1000 * 60 * 60);

    if (hoursFromNow > 0 && hoursFromNow <= hoursAhead && snow > 0) {
      if (startsIn === null) {
        startsIn = Math.round(hoursFromNow);
      }
      if (snow > peakIntensity) {
        peakIntensity = snow;
        peakHour = Math.round(hoursFromNow);
      }
      duration++;
    }
  });

  return { startsIn, peakHour, peakIntensity, duration };
}

function calculateForecastPeriod(hourlyTimes, data, now, hoursAhead) {
  const temps = [];
  const winds = [];
  const gusts = [];
  const weatherCodes = [];
  const precipProbs = [];
  const visibilities = [];
  const cloudCovers = [];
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

export function processWeatherData(rawData) {
  const now = new Date();
  const hourlyTimes = rawData.hourly.time.map(t => new Date(t));

  let snowfall12h = 0;
  let snowfall24h = 0;
  let snowfall48h = 0;
  let snowfall7d = 0;

  rawData.hourly.snowfall.forEach((snow, index) => {
    const time = hourlyTimes[index];
    const hoursAgo = (now.getTime() - time.getTime()) / (1000 * 60 * 60);

    if (hoursAgo >= 0 && hoursAgo <= 12) snowfall12h += snow || 0;
    if (hoursAgo >= 0 && hoursAgo <= 24) snowfall24h += snow || 0;
    if (hoursAgo >= 0 && hoursAgo <= 48) snowfall48h += snow || 0;
    if (hoursAgo >= 0 && hoursAgo <= 168) snowfall7d += snow || 0;
  });

  const forecast24h = calculateForecastPeriod(hourlyTimes, rawData, now, 24);
  const forecast48h = calculateForecastPeriod(hourlyTimes, rawData, now, 48);
  const forecast72h = calculateForecastPeriod(hourlyTimes, rawData, now, 72);

  let currentSnowDepth = 0;
  if (rawData.hourly.snow_depth && rawData.hourly.snow_depth.length > 0) {
    let closestIndex = 0;
    let closestDiff = Infinity;
    hourlyTimes.forEach((time, index) => {
      const diff = Math.abs(time.getTime() - now.getTime());
      if (diff < closestDiff) {
        closestDiff = diff;
        closestIndex = index;
      }
    });
    currentSnowDepth = rawData.hourly.snow_depth[closestIndex] || 0;
  }

  return {
    current: {
      temperature: rawData.current.temperature_2m,
      windSpeed: rawData.current.wind_speed_10m,
      snowfall: rawData.current.snowfall,
      precipitation: rawData.current.precipitation,
      weatherCode: rawData.current.weather_code,
    },
    hourly: {
      time: rawData.hourly.time,
      temperature: rawData.hourly.temperature_2m,
      snowfall: rawData.hourly.snowfall,
      snowDepth: rawData.hourly.snow_depth,
      windSpeed: rawData.hourly.wind_speed_10m,
      windGusts: rawData.hourly.wind_gusts_10m || [],
      precipitation: rawData.hourly.precipitation,
      precipitationProbability: rawData.hourly.precipitation_probability || [],
      weatherCode: rawData.hourly.weather_code || [],
      visibility: rawData.hourly.visibility || [],
      cloudCover: rawData.hourly.cloud_cover || [],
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
}
