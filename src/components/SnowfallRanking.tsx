import { useState, useMemo } from 'react';
import type { ResortWithWeather, Units, TimeMode } from '../types';
import { passNames, areaNames } from '../data/resorts';
import { useSwipeGesture } from '../hooks/useSwipeGesture';
import { formatSnowfall } from '../utils/conversions';

type TimePeriod = '24h' | '48h' | '7d';

interface Props {
  resorts: ResortWithWeather[];
  units: Units;
  timeMode: TimeMode;
  onSwipe?: (direction: 'left' | 'right') => void;
}

const periodLabels: Record<TimePeriod, string> = {
  '24h': '24h',
  '48h': '48h',
  '7d': '7 Day',
};

export function SnowfallRanking({ resorts, units, timeMode, onSwipe }: Props) {
  const [period, setPeriod] = useState<TimePeriod>('24h');
  const isImperial = units === 'imperial';
  const isForecast = timeMode !== 'now';

  const swipeHandlers = useSwipeGesture({
    onSwipeLeft: onSwipe ? () => onSwipe('left') : undefined,
    onSwipeRight: onSwipe ? () => onSwipe('right') : undefined,
    minDistance: 50,
  });

  const formatSnow = (cm: number) => formatSnowfall(cm, isImperial);

  // Sort resorts by selected period snowfall, only include those with weather data
  const rankedResorts = useMemo(() => {
    const getSnowfall = (weather: ResortWithWeather['weather']) => {
      if (!weather) return 0;

      // For forecast mode, show forecast snowfall based on global timeMode
      if (isForecast) {
        switch (timeMode) {
          case '24h': return weather.forecast24h?.totalSnowfall ?? 0;
          case '48h': return weather.forecast48h?.totalSnowfall ?? 0;
          case '72h': return weather.forecast72h?.totalSnowfall ?? 0;
          default: return 0;
        }
      }

      // For "now" mode, use local period toggle for historical snowfall
      switch (period) {
        case '24h': return weather.snowfall24h;
        case '48h': return weather.snowfall48h;
        case '7d': return weather.snowfall7d;
      }
    };

    return resorts
      .filter((r) => r.weather !== null)
      .map((r) => ({
        ...r,
        snowfall: getSnowfall(r.weather),
      }))
      .sort((a, b) => b.snowfall - a.snowfall);
  }, [resorts, timeMode, period, isForecast]);

  if (rankedResorts.length === 0) {
    return null;
  }

  const maxSnow = Math.max(...rankedResorts.map((r) => r.snowfall), 1);

  // Determine magnitude tier based on max snowfall (adjusted for time period)
  const getMagnitudeLabel = (max: number) => {
    const thresholds = {
      '24h': { epic: 30, good: 15, light: 5 },
      '48h': { epic: 50, good: 25, light: 10 },
      '7d': { epic: 100, good: 50, light: 20 },
    };
    const t = thresholds[period];
    if (max >= t.epic) return { label: 'POWDER ALERT', class: 'magnitude-epic' };
    if (max >= t.good) return { label: 'Fresh Snow', class: 'magnitude-good' };
    if (max >= t.light) return { label: 'Light Snow', class: 'magnitude-light' };
    return { label: 'Dry Spell', class: 'magnitude-dry' };
  };

  const magnitude = getMagnitudeLabel(maxSnow);

  // Build title based on mode
  const getTitle = () => {
    if (isForecast) {
      return `${timeMode} Forecast`;
    }
    return `${periodLabels[period]} Snowfall`;
  };

  return (
    <div
      className="snowfall-ranking"
      {...swipeHandlers}
    >
      <div className="ranking-header">
        <div className="ranking-title-section">
          <h2 className="ranking-title">{getTitle()}</h2>
          <span className={`magnitude-badge ${magnitude.class}`}>
            {magnitude.label}
          </span>
        </div>
        <div className="ranking-controls">
          {!isForecast && (
            <div className="period-toggle">
              {(['24h', '48h', '7d'] as TimePeriod[]).map((p) => (
                <button
                  key={p}
                  className={`period-btn ${period === p ? 'active' : ''}`}
                  onClick={() => setPeriod(p)}
                >
                  {periodLabels[p]}
                </button>
              ))}
            </div>
          )}
          <div className="ranking-scale">
            <span className="scale-label">0</span>
            <div className="scale-bar"></div>
            <span className="scale-label">{formatSnow(maxSnow)}</span>
          </div>
        </div>
      </div>

      <div className="ranking-list">
        {rankedResorts.map((resort, index) => {
          const percentage = maxSnow > 0 ? (resort.snowfall / maxSnow) * 100 : 0;
          const pass = passNames[resort.pass];
          const isTop = index === 0 && resort.snowfall > 0;

          return (
            <div
              key={resort.id}
              className={`ranking-item ${isTop ? 'top-resort' : ''}`}
            >
              <div className="ranking-position">
                {index + 1}
              </div>
              <div className="ranking-resort-info">
                <span className="ranking-resort-name">{resort.name}</span>
                <span className="ranking-area-name">{areaNames[resort.area]}</span>
                {resort.pass !== 'independent' && (
                  <span
                    className="ranking-pass-indicator"
                    style={{ backgroundColor: pass.color }}
                    title={pass.name}
                  />
                )}
              </div>
              <div className="ranking-bar-container">
                <div
                  className="ranking-bar"
                  style={{
                    width: `${percentage}%`,
                    opacity: percentage > 0 ? 0.4 + (percentage / 100) * 0.6 : 0.2,
                  }}
                />
                <span className="ranking-amount">
                  {resort.snowfall > 0 ? formatSnow(resort.snowfall) : '—'}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
