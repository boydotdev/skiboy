import { useMemo } from 'react';
import type { ResortWithWeather, Units, Resort, TimeMode } from '../types';
import { areaNames } from '../data/resorts';
import { ResortCard } from './ResortCard';

interface Props {
  area: string;
  resorts: ResortWithWeather[];
  units: Units;
  timeMode: TimeMode;
  onTrailMapClick: (resort: Resort) => void;
  onWebcamClick: (resort: Resort) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onSwipeTime?: (direction: 'left' | 'right') => void;
}

export function AreaSection({
  area,
  resorts,
  units,
  timeMode,
  onTrailMapClick,
  onWebcamClick,
  collapsed,
  onToggleCollapse,
  onSwipeTime,
}: Props) {
  // Sort resorts by snowfall based on time mode
  const sortedResorts = useMemo(() => {
    return [...resorts].sort((a, b) => {
      let snowA: number, snowB: number;
      if (timeMode === 'now') {
        snowA = a.weather?.snowfall24h ?? -1;
        snowB = b.weather?.snowfall24h ?? -1;
      } else if (timeMode === '24h') {
        snowA = a.weather?.forecast24h?.totalSnowfall ?? -1;
        snowB = b.weather?.forecast24h?.totalSnowfall ?? -1;
      } else if (timeMode === '48h') {
        snowA = a.weather?.forecast48h?.totalSnowfall ?? -1;
        snowB = b.weather?.forecast48h?.totalSnowfall ?? -1;
      } else {
        snowA = a.weather?.forecast72h?.totalSnowfall ?? -1;
        snowB = b.weather?.forecast72h?.totalSnowfall ?? -1;
      }
      return snowB - snowA;
    });
  }, [resorts, timeMode]);

  if (resorts.length === 0) return null;

  return (
    <section className="area-section">
      <button
        type="button"
        className="area-header"
        onClick={onToggleCollapse}
        aria-expanded={!collapsed}
      >
        <span className="area-heading">
          <small>Zone report</small>
          <span className="area-title">{areaNames[area]}</span>
        </span>
        <span className="area-meta">
          {resorts.length} {resorts.length === 1 ? 'resort' : 'resorts'}
          <span className={`collapse-icon ${collapsed ? 'collapsed' : ''}`} aria-hidden="true">↓</span>
        </span>
      </button>
      {!collapsed && (
        <div className="resorts-grid">
          {sortedResorts.map((resort) => (
            <ResortCard
              key={resort.id}
              resort={resort}
              units={units}
              timeMode={timeMode}
              onTrailMapClick={onTrailMapClick}
              onWebcamClick={onWebcamClick}
              onSwipeTime={onSwipeTime}
            />
          ))}
        </div>
      )}
    </section>
  );
}
