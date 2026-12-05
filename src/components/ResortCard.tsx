import type { CSSProperties } from 'react';
import type { ResortWithWeather, Units, Resort, TimeMode, ForecastPeriod } from '../types';
import { passNames } from '../data/resorts';
import { getWeatherDescription, getWeatherEmoji, generateForecastNarrative } from '../services/weather';
import { formatTemperature, formatSnowfall, formatWindSpeed, formatElevation } from '../utils/conversions';
import { useSwipeGesture } from '../hooks/useSwipeGesture';

interface Props {
  resort: ResortWithWeather;
  units: Units;
  timeMode: TimeMode;
  onTrailMapClick: (resort: Resort) => void;
  onWebcamClick: (resort: Resort) => void;
  onSwipeTime?: (direction: 'left' | 'right') => void;
}

export function ResortCard({ resort, units, timeMode, onTrailMapClick, onWebcamClick, onSwipeTime }: Props) {
  const pass = passNames[resort.pass];
  const isImperial = units === 'imperial';
  const isForecast = timeMode !== 'now';

  // Swipe gesture handling
  const swipeHandlers = useSwipeGesture({
    onSwipeLeft: onSwipeTime ? () => onSwipeTime('left') : undefined,
    onSwipeRight: onSwipeTime ? () => onSwipeTime('right') : undefined,
    minDistance: 60,
    verticalThreshold: 1.5,
  });

  // Get the forecast period based on timeMode
  const getForecast = (): ForecastPeriod | null => {
    if (!resort.weather || !isForecast) return null;
    switch (timeMode) {
      case '24h': return resort.weather.forecast24h;
      case '48h': return resort.weather.forecast48h;
      case '72h': return resort.weather.forecast72h;
      default: return null;
    }
  };

  const forecast = getForecast();

  // Check if it's actively snowing (only for current mode)
  const isSnowing = !isForecast && resort.weather && (
    resort.weather.current.snowfall > 0 ||
    (resort.weather.current.weatherCode >= 71 && resort.weather.current.weatherCode <= 77) ||
    (resort.weather.current.weatherCode >= 85 && resort.weather.current.weatherCode <= 86)
  );

  // Check if forecast predicts snow
  const forecastSnow = isForecast && forecast && forecast.totalSnowfall > 0;

  const getDirectionsUrl = () => {
    return `https://www.google.com/maps/dir/?api=1&destination=${resort.latitude},${resort.longitude}`;
  };

  const getMsnWeatherMapUrl = () => {
    // Build location object for MSN weather maps
    const locData = {
      l: resort.name,
      r: '',
      c: 'United States',
      i: 'US',
      g: 'en-us',
      x: resort.longitude.toString(),
      y: resort.latitude.toString(),
    };
    const locBase64 = btoa(JSON.stringify(locData));
    return `https://www.msn.com/en-us/weather/maps/winterstorm/in-${encodeURIComponent(resort.name)}?loc=${encodeURIComponent(locBase64)}&weadegreetype=F&zoom=7`;
  };

  const getLiftStatusColor = (percentage: number) => {
    if (percentage >= 80) return '#22c55e';
    if (percentage >= 50) return '#eab308';
    if (percentage > 0) return '#f97316';
    return '#ef4444';
  };

  const cardClass = `resort-card${isSnowing ? ' snowing' : ''}${forecastSnow ? ' forecast-snow' : ''}`;

  return (
    <article
      className={cardClass}
      data-pass={resort.pass}
      style={{ '--card-pass': pass.accent } as CSSProperties}
      {...swipeHandlers}
    >
      {/* SECTION 1: Header (resort name + pass badge) */}
      <div className="resort-header">
        <div>
          <h3 className="resort-name">{resort.name}</h3>
          <span className="resort-japanese">{resort.japaneseName}</span>
        </div>
        {resort.pass !== 'independent' && (
          <span className="pass-badge" style={{ backgroundColor: pass.color }}>
            {pass.name}
          </span>
        )}
      </div>

      {/* SECTION 2: Stats row (elevation, lifts, runs) */}
      <div className="resort-stats">
        <span className="stat">
          {formatElevation(resort.elevation.base, isImperial)} - {formatElevation(resort.elevation.summit, isImperial)}
        </span>
        <span className="stat-divider">•</span>
        <span className="stat">{resort.lifts} lifts</span>
        <span className="stat-divider">•</span>
        <span className="stat">{resort.runs} runs</span>
      </div>

      {/* SECTION 3: Quick Actions Bar */}
      <div className="resort-actions">
        <button
          type="button"
          className="action-btn"
          onClick={() => onTrailMapClick(resort)}
          title="Trail Map"
          aria-label={`Open ${resort.name} trail map`}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6" />
            <line x1="8" y1="2" x2="8" y2="18" />
            <line x1="16" y1="6" x2="16" y2="22" />
          </svg>
          <span className="action-label">Map</span>
        </button>
        <a
          href={resort.website}
          target="_blank"
          rel="noopener noreferrer"
          className="action-btn"
          title="Resort Website"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <line x1="2" y1="12" x2="22" y2="12" />
            <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
          </svg>
          <span className="action-label">Web</span>
        </a>
        {resort.webcams && resort.webcams.length > 0 && (
          <button
            type="button"
            className="action-btn cams"
            onClick={() => onWebcamClick(resort)}
            title="Webcams"
            aria-label={`Open ${resort.name} webcams`}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M23 7l-7 5 7 5V7z" />
              <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
            </svg>
            <span className="action-label">Cams</span>
          </button>
        )}
        <a
          href={getMsnWeatherMapUrl()}
          target="_blank"
          rel="noopener noreferrer"
          className="action-btn radar"
          title="Weather Radar Map"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <circle cx="12" cy="12" r="6" />
            <circle cx="12" cy="12" r="2" />
            <line x1="12" y1="2" x2="12" y2="6" />
            <line x1="12" y1="18" x2="12" y2="22" />
          </svg>
          <span className="action-label">Radar</span>
        </a>
        <a
          href={getDirectionsUrl()}
          target="_blank"
          rel="noopener noreferrer"
          className="action-btn directions"
          title="Get Directions"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="3 11 22 2 13 21 11 13 3 11" />
          </svg>
          <span className="action-label">Go</span>
        </a>
      </div>

      {/* SECTION 4: Snowfall summary */}
      <div className={`snowfall-summary${isForecast ? ' forecast-mode' : ''}`}>
        <h4>{isForecast ? 'Forecast Snowfall' : 'Recent Snowfall'}</h4>
        <div className="snowfall-grid">
          {isForecast ? (
            <>
              <div className="snowfall-item">
                <span className="snowfall-period">24h</span>
                <span className="snowfall-amount highlight">
                  {resort.weather?.forecast24h ? formatSnowfall(resort.weather.forecast24h.totalSnowfall, isImperial) : '—'}
                </span>
              </div>
              <div className="snowfall-item">
                <span className="snowfall-period">48h</span>
                <span className="snowfall-amount highlight">
                  {resort.weather?.forecast48h ? formatSnowfall(resort.weather.forecast48h.totalSnowfall, isImperial) : '—'}
                </span>
              </div>
              <div className="snowfall-item">
                <span className="snowfall-period">72h</span>
                <span className="snowfall-amount highlight">
                  {resort.weather?.forecast72h ? formatSnowfall(resort.weather.forecast72h.totalSnowfall, isImperial) : '—'}
                </span>
              </div>
            </>
          ) : (
            <>
              <div className="snowfall-item">
                <span className="snowfall-period">24h</span>
                <span className="snowfall-amount highlight">
                  {resort.weather ? formatSnowfall(resort.weather.snowfall24h, isImperial) : '—'}
                </span>
              </div>
              <div className="snowfall-item">
                <span className="snowfall-period">48h</span>
                <span className="snowfall-amount highlight">
                  {resort.weather ? formatSnowfall(resort.weather.snowfall48h, isImperial) : '—'}
                </span>
              </div>
              <div className="snowfall-item">
                <span className="snowfall-period">7d</span>
                <span className="snowfall-amount highlight">
                  {resort.weather ? formatSnowfall(resort.weather.snowfall7d, isImperial) : '—'}
                </span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* SECTION 5: Weather section (ALWAYS shown) */}
      <div className="weather-data">
        {resort.loading ? (
          <div className="loading-placeholder">
            <div className="current-conditions">
              <div className="weather-main">
                <span className="weather-emoji">☁️</span>
                <span className="temperature">—</span>
              </div>
              <div className="weather-description">Loading weather data...</div>
            </div>
            <div className="weather-details">
              <div className="detail-item">
                <span className="detail-label">Wind</span>
                <span className="detail-value">—</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">{isForecast ? 'Expected Snow' : '12h Snow'}</span>
                <span className="detail-value">—</span>
              </div>
            </div>
          </div>
        ) : resort.error || !resort.weather ? (
          <div className="loading-placeholder">
            <div className="current-conditions">
              <div className="weather-main">
                <span className="weather-emoji loading-pulse">☁️</span>
                <span className="temperature">—</span>
              </div>
              <div className="weather-description">Updating weather data...</div>
            </div>
            <div className="weather-details">
              <div className="detail-item">
                <span className="detail-label">Wind</span>
                <span className="detail-value">—</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">{isForecast ? 'Expected Snow' : '12h Snow'}</span>
                <span className="detail-value">—</span>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="current-conditions">
              <div className="weather-main">
                <span className="weather-emoji">
                  {isForecast && forecast
                    ? getWeatherEmoji(forecast.dominantWeatherCode)
                    : getWeatherEmoji(resort.weather.current.weatherCode)}
                </span>
                <span className="temperature">
                  {isForecast && forecast
                    ? formatTemperature(forecast.avgTemperature, isImperial)
                    : formatTemperature(resort.weather.current.temperature, isImperial)}
                </span>
              </div>
              <div className="weather-description">
                {isForecast && forecast ? (
                  <>
                    <span className="forecast-label">{timeMode} forecast: </span>
                    {getWeatherDescription(forecast.dominantWeatherCode)}
                  </>
                ) : (
                  getWeatherDescription(resort.weather.current.weatherCode)
                )}
              </div>
            </div>

            <div className="weather-details">
              <div className="detail-item">
                <span className="detail-label">{isForecast ? 'Max Wind' : 'Wind'}</span>
                <span className="detail-value">
                  {isForecast && forecast
                    ? formatWindSpeed(forecast.maxWindSpeed, isImperial)
                    : formatWindSpeed(resort.weather.current.windSpeed, isImperial)}
                </span>
              </div>
              <div className="detail-item">
                <span className="detail-label">{isForecast ? 'Expected Snow' : '12h Snow'}</span>
                <span className={`detail-value${isForecast && forecast && forecast.totalSnowfall > 0 ? ' forecast-highlight' : ''}`}>
                  {isForecast && forecast
                    ? formatSnowfall(forecast.totalSnowfall, isImperial)
                    : formatSnowfall(resort.weather.snowfall12h, isImperial)}
                </span>
              </div>
            </div>
          </>
        )}
      </div>

      {/* SECTION 6: Lift Status OR Forecast Blurb */}
      {isForecast && forecast ? (
        <div className="forecast-blurb">
          <div className="forecast-blurb-label">{timeMode} Outlook</div>
          <div className="forecast-blurb-text">
            {generateForecastNarrative(forecast, isImperial)}
          </div>
        </div>
      ) : (
        <div className="lift-status">
          <div className="lift-status-header">
            <span className="lift-status-label">Lifts Open</span>
            <span
              className={`lift-status-value${!resort.liftStatus ? ' no-data' : ''}`}
              style={resort.liftStatus ? { color: getLiftStatusColor(resort.liftStatus.percentage) } : undefined}
            >
              {resort.liftStatus ? `${resort.liftStatus.open}/${resort.liftStatus.total}` : '—'}
            </span>
          </div>
          <div className="lift-status-bar">
            {resort.liftStatus && (
              <div
                className="lift-status-fill"
                role="progressbar"
                aria-label={`${resort.name} lifts open`}
                aria-valuenow={resort.liftStatus.percentage}
                aria-valuemin={0}
                aria-valuemax={100}
                style={{
                  width: `${resort.liftStatus.percentage}%`,
                  backgroundColor: getLiftStatusColor(resort.liftStatus.percentage),
                }}
              />
            )}
          </div>
          <div className="lift-status-link-row">
            {resort.liftStatus && resort.liftStatusUrl ? (
              <a
                href={resort.liftStatusUrl.startsWith('https://liftie')
                  ? `https://liftie.info/resort/${resort.id === 'niseko-united' ? 'niseko' : resort.id}`
                  : resort.liftStatusUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="lift-status-link"
              >
                View all lifts
              </a>
            ) : (
              <span className="lift-status-link-placeholder">&nbsp;</span>
            )}
          </div>
        </div>
      )}
    </article>
  );
}
