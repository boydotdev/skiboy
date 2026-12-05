import { lazy, Suspense, useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { resorts, passNames, areaNames } from './data/resorts';
import { fetchAllConditions } from './services/conditions';
import { config, regionSites } from './config';
import type { RegionId, WeatherSourceId } from './config';
import type { ResortWithWeather, Units, Resort, TimeMode } from './types';
import { AreaSection } from './components/AreaSection';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { useLocalStorage } from './hooks/useLocalStorage';
import { useSwipeGesture } from './hooks/useSwipeGesture';
import {
  isChristmasModeActive,
  shouldShowChristmasSettings,
  setChristmasModePreference,
} from './utils/christmas';
import './App.css';

type ViewMode = 'cards' | 'map';
type PassFilter = Resort['pass'] | 'all';

const ResortMap = lazy(() => import('./components/ResortMap').then((module) => ({ default: module.ResortMap })));
const TrailMapModal = lazy(() => import('./components/TrailMapModal').then((module) => ({ default: module.TrailMapModal })));
const WebcamModal = lazy(() => import('./components/WebcamModal').then((module) => ({ default: module.WebcamModal })));
const SnowfallRanking = lazy(() => import('./components/SnowfallRanking').then((module) => ({ default: module.SnowfallRanking })));
const SettingsModal = lazy(() => import('./components/SettingsModal').then((module) => ({ default: module.SettingsModal })));
const ChristmasMode = lazy(() => import('./components/ChristmasMode').then((module) => ({ default: module.ChristmasMode })));
const OfflineView = lazy(() => import('./components/OfflineView').then((module) => ({ default: module.OfflineView })));

// Section ordering includes 'snowfall-rankings' as a special key
const SNOWFALL_RANKINGS_KEY = 'snowfall-rankings';

// Get default section order (snowfall rankings first, then areas)
const getDefaultSectionOrder = () => [SNOWFALL_RANKINGS_KEY, ...config.areas];

// Time modes for swipe navigation
const timeModes: TimeMode[] = ['now', '24h', '48h', '72h'];

const regionCopy: Record<RegionId, { deskCode: string; eyebrow: string; description: string }> = {
  japan: {
    deskCode: 'JP / 43°N',
    eyebrow: 'Hokkaido field report',
    description: 'Cold smoke, coastal storms, and lift-by-lift intelligence from Niseko to Asahikawa.',
  },
  colorado: {
    deskCode: 'CO / 39°N',
    eyebrow: 'Rockies field report',
    description: 'Continental powder, high-alpine wind, and the next 72 hours across Colorado.',
  },
  'wa-or': {
    deskCode: 'PNW / 46°N',
    eyebrow: 'Cascades field report',
    description: 'Storm totals, freezing levels, and lift status from Baker to the Oregon Cascades.',
  },
  northeast: {
    deskCode: 'NE / 44°N',
    eyebrow: 'Eastern field report',
    description: 'Fresh snow, wind holds, and mountain operations across Vermont and New Hampshire.',
  },
};

document.documentElement.dataset.region = config.id;

function App() {
  const isOnline = useOnlineStatus();
  const [resortsWithWeather, setResortsWithWeather] = useState<ResortWithWeather[]>(
    resorts.map((r) => ({ ...r, weather: null, liftStatus: null, loading: true, error: null }))
  );
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [units, setUnits] = useLocalStorage<Units>('units', config.defaultUnits);
  const [viewMode, setViewMode] = useState<ViewMode>('cards');
  const [timeMode, setTimeMode] = useState<TimeMode>('now');
  const [passFilter, setPassFilter] = useState<PassFilter>('all');
  const [selectedTrailMap, setSelectedTrailMap] = useState<Resort | null>(null);
  const [selectedWebcamResort, setSelectedWebcamResort] = useState<Resort | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [collapsedAreas, setCollapsedAreas] = useLocalStorage<Record<string, boolean>>('collapsedAreas', {});
  const [snowfallRankingCollapsed, setSnowfallRankingCollapsed] = useLocalStorage<boolean>('snowfallRankingCollapsed', true);
  const [weatherSource, setWeatherSource] = useLocalStorage<WeatherSourceId>(
    'weatherSource',
    (() => {
      // Validate saved value is a valid source for this region
      const saved = localStorage.getItem('weatherSource');
      if (saved && config.weatherSources.some(s => s.id === saved)) {
        return saved as WeatherSourceId;
      }
      return config.defaultWeatherSource;
    })()
  );
  const [orderedSections, setOrderedSections] = useLocalStorage<string[]>(
    'sectionOrder',
    (() => {
      const defaultOrder = getDefaultSectionOrder();
      const saved = localStorage.getItem('sectionOrder');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          // Validate saved order contains all current sections
          if (parsed && parsed.length === defaultOrder.length &&
              defaultOrder.every((s: string) => parsed.includes(s))) {
            return parsed;
          }
        } catch {
          // Fall through to default
        }
      }
      return defaultOrder;
    })()
  );
  const [christmasModeEnabled, setChristmasModeEnabled] = useState<boolean>(() => {
    return isChristmasModeActive();
  });

  // Track retry count to prevent infinite retries
  const retryCountRef = useRef<number>(0);
  const maxRetries = 3;
  // Track if server has completed initial data load
  const [serverInitialLoadComplete, setServerInitialLoadComplete] = useState<boolean>(true);
  // Ref to track if we have data (for stale-while-revalidate pattern)
  const hasDataRef = useRef<boolean>(false);

  const toggleAreaCollapse = useCallback((area: string) => {
    setCollapsedAreas((prev) => ({ ...prev, [area]: !prev[area] }));
  }, [setCollapsedAreas]);

  const toggleSnowfallRanking = useCallback(() => {
    setSnowfallRankingCollapsed((prev) => !prev);
  }, [setSnowfallRankingCollapsed]);

  const handleSwipeTime = useCallback((direction: 'left' | 'right') => {
    const currentIndex = timeModes.indexOf(timeMode);
    if (direction === 'left' && currentIndex < timeModes.length - 1) {
      setTimeMode(timeModes[currentIndex + 1]);
    } else if (direction === 'right' && currentIndex > 0) {
      setTimeMode(timeModes[currentIndex - 1]);
    }
  }, [timeMode]);

  // Swipe gesture handling for time bar
  const swipeHandlers = useSwipeGesture({
    onSwipeLeft: () => handleSwipeTime('left'),
    onSwipeRight: () => handleSwipeTime('right'),
    minDistance: 50,
  });

  const fetchAllData = useCallback(async () => {
    // Only show loading state if we don't have any data yet (stale-while-revalidate)
    if (!hasDataRef.current) {
      setResortsWithWeather((prev) =>
        prev.map((r) => ({ ...r, loading: true, error: null }))
      );
    }

    try {
      const conditions = await fetchAllConditions(weatherSource);

      // Track if server has finished its initial data load
      const serverReady = conditions.initialLoadComplete !== false;
      setServerInitialLoadComplete(serverReady);

      // If server is still loading initial data and we have no existing data, keep loading state
      if (!serverReady) {
        if (!hasDataRef.current) {
          setResortsWithWeather((prev) =>
            prev.map((r) => ({ ...r, loading: true, error: null }))
          );
        }
        return;
      }

      const updated = resorts.map((resort) => {
        const data = conditions.resorts[resort.id];
        if (data) {
          return {
            ...resort,
            weather: data.weather,
            liftStatus: data.liftStatus,
            loading: false,
            error: data.error,
          };
        }
        return { ...resort, weather: null, liftStatus: null, loading: false, error: 'No data' };
      });

      // Check if we got any valid weather data
      const hasWeatherData = updated.some((r) => r.weather !== null);
      hasDataRef.current = hasWeatherData;

      setResortsWithWeather(updated);
      setLastUpdated(conditions.lastUpdated ? new Date(conditions.lastUpdated) : new Date());
    } catch (err) {
      // If we have existing data, keep showing it (don't overwrite with error)
      if (hasDataRef.current) {
        console.error('Failed to refresh data, keeping existing:', err);
        return;
      }
      // Only show error state if we have no existing data
      setResortsWithWeather((prev) =>
        prev.map((r) => ({
          ...r,
          loading: false,
          error: err instanceof Error ? err.message : 'Failed to load',
        }))
      );
    }
  }, [weatherSource]);

  useEffect(() => {
    const initialFetch = window.setTimeout(() => {
      void fetchAllData();
    }, 0);
    // Reset retry count when weather source changes
    retryCountRef.current = 0;
    return () => window.clearTimeout(initialFetch);
  }, [fetchAllData]);

  // Auto-retry when server is still loading or some cards are missing weather data
  useEffect(() => {
    // If server hasn't finished initial load, poll frequently (every 2 seconds)
    if (!serverInitialLoadComplete) {
      const retryTimer = setTimeout(() => {
        console.log('Server still loading, retrying...');
        fetchAllData();
      }, 2000);
      return () => clearTimeout(retryTimer);
    }

    // Otherwise, retry for missing data with normal backoff
    const hasMissingData = resortsWithWeather.some(
      (r) => !r.loading && !r.weather && !r.error
    );

    if (hasMissingData && retryCountRef.current < maxRetries) {
      // Poll every 15 seconds until all cards have data (max 3 retries)
      const retryTimer = setTimeout(() => {
        retryCountRef.current += 1;
        console.log(`Retrying to fetch missing weather data... (attempt ${retryCountRef.current}/${maxRetries})`);
        fetchAllData();
      }, 15000);

      return () => clearTimeout(retryTimer);
    }
  }, [resortsWithWeather, fetchAllData, serverInitialLoadComplete]);

  const handleSourceChange = (source: WeatherSourceId) => {
    setWeatherSource(source);
  };

  const handleUnitsChange = (newUnits: Units) => {
    setUnits(newUnits);
  };

  const handleSectionsReorder = (newOrder: string[]) => {
    setOrderedSections(newOrder);
  };

  const handleChristmasModeChange = (enabled: boolean) => {
    setChristmasModeEnabled(enabled);
    setChristmasModePreference(enabled);
  };

  const passCounts = useMemo(() => {
    return resorts.reduce<Record<Resort['pass'], number>>((counts, resort) => {
      counts[resort.pass] += 1;
      return counts;
    }, { epic: 0, ikon: 0, indy: 0, independent: 0 });
  }, []);

  const filteredResortsWithWeather = useMemo(() => {
    if (passFilter === 'all') return resortsWithWeather;
    return resortsWithWeather.filter((resort) => resort.pass === passFilter);
  }, [passFilter, resortsWithWeather]);

  const filteredResorts = useMemo(() => {
    if (passFilter === 'all') return resorts;
    return resorts.filter((resort) => resort.pass === passFilter);
  }, [passFilter]);

  const reportLeader = useMemo(() => {
    const getSnowfall = (resort: ResortWithWeather) => {
      if (!resort.weather) return -1;
      if (timeMode === '24h') return resort.weather.forecast24h?.totalSnowfall ?? -1;
      if (timeMode === '48h') return resort.weather.forecast48h?.totalSnowfall ?? -1;
      if (timeMode === '72h') return resort.weather.forecast72h?.totalSnowfall ?? -1;
      return resort.weather.snowfall24h;
    };

    return [...filteredResortsWithWeather]
      .filter((resort) => resort.weather)
      .sort((a, b) => getSnowfall(b) - getSnowfall(a))[0] ?? null;
  }, [filteredResortsWithWeather, timeMode]);

  const updatedLabel = lastUpdated
    ? lastUpdated.toLocaleTimeString(config.locale, {
        timeZone: config.timezone,
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Syncing';

  const activeCopy = regionCopy[config.id];

  // Memoize rendered sections to prevent unnecessary recalculations
  const renderedSections = useMemo(() => {
    return orderedSections.map((section) => {
      if (section === SNOWFALL_RANKINGS_KEY) {
        return (
          <section key={section} className="snowfall-ranking-section">
            <button
              type="button"
              className="snowfall-ranking-toggle"
              onClick={toggleSnowfallRanking}
              aria-expanded={!snowfallRankingCollapsed}
            >
              <span className="ranking-toggle-title">
                <small>Regional scan</small>
                <span className="snowfall-ranking-title">Snowfall rankings</span>
              </span>
              <span className="ranking-toggle-meta">
                {filteredResortsWithWeather.length} stations
                <span className={`collapse-icon ${snowfallRankingCollapsed ? 'collapsed' : ''}`} aria-hidden="true">↓</span>
              </span>
            </button>
            {!snowfallRankingCollapsed && (
              <Suspense fallback={<div className="section-loading">Loading snowfall table…</div>}>
                <SnowfallRanking resorts={filteredResortsWithWeather} units={units} timeMode={timeMode} onSwipe={handleSwipeTime} />
              </Suspense>
            )}
          </section>
        );
      }
      return (
        <AreaSection
          key={section}
          area={section}
          resorts={filteredResortsWithWeather.filter((r) => r.area === section)}
          units={units}
          timeMode={timeMode}
          onTrailMapClick={setSelectedTrailMap}
          onWebcamClick={setSelectedWebcamResort}
          collapsed={collapsedAreas[section] || false}
          onToggleCollapse={() => toggleAreaCollapse(section)}
          onSwipeTime={handleSwipeTime}
        />
      );
    });
  }, [orderedSections, filteredResortsWithWeather, units, timeMode, snowfallRankingCollapsed, collapsedAreas, handleSwipeTime, toggleAreaCollapse, toggleSnowfallRanking]);

  return (
    <div className="app" data-region={config.id}>
      {christmasModeEnabled && (
        <Suspense fallback={null}>
          <ChristmasMode enabled />
        </Suspense>
      )}

      <header className="header">
        <div className="site-nav">
          <a className="brand-lockup" href="/" aria-label={`${config.name} Ski Conditions home`}>
            <svg className="brand-mark" viewBox="0 0 48 48" aria-hidden="true">
              <path d="M3 38 17 15l7 11 6-9 15 21H3Z" className="brand-mark-fill" />
              <path d="m11 38 9-14 4 6 6-8 12 16" className="brand-mark-line" />
              <path d="M7 42h34" className="brand-mark-base" />
            </svg>
            <span>
              <strong>Snowdesk</strong>
              <small>Mountain intelligence</small>
            </span>
          </a>

          <nav className="region-nav" aria-label="Ski regions">
            {regionSites.map((region) => (
              <a
                key={region.id}
                href={region.href}
                className={region.id === config.id ? 'active' : ''}
                aria-current={region.id === config.id ? 'page' : undefined}
              >
                {region.label}
              </a>
            ))}
          </nav>

          <button
            className="settings-btn"
            onClick={() => setSettingsOpen(true)}
            aria-label="Open dashboard settings"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M6 14v6" />
            </svg>
            <span>Setup</span>
          </button>
        </div>

        <div className="hero">
          <div className="hero-copy">
            <p className="hero-eyebrow">
              <span className="live-pulse" aria-hidden="true" />
              {activeCopy.eyebrow}
            </p>
            <h1>
              <span>{config.name}</span>
              Snow desk
            </h1>
            <p className="hero-description">{activeCopy.description}</p>
          </div>

          <aside className="dispatch-board" aria-label="Current report summary" aria-live="polite">
            <div className="dispatch-heading">
              <span>Current transmission</span>
              <strong>{activeCopy.deskCode}</strong>
            </div>
            <dl>
              <div>
                <dt>Resorts</dt>
                <dd>{filteredResorts.length}<small> / {resorts.length}</small></dd>
              </div>
              <div>
                <dt>Snow leader</dt>
                <dd className="leader-name">{reportLeader?.name ?? 'Reading stations'}</dd>
              </div>
              <div>
                <dt>Report time</dt>
                <dd>{updatedLabel}</dd>
              </div>
            </dl>
            <div className="dispatch-status">
              <span className={isOnline ? 'online' : 'offline'}>{isOnline ? 'Live network' : 'Offline maps'}</span>
              <span>{timeMode === 'now' ? 'Observed / 24h snow' : `${timeMode} forecast`}</span>
            </div>
          </aside>
        </div>
      </header>

      <div
        className="sticky-time-bar"
        {...swipeHandlers}
      >
        <div className="control-deck">
          <div className="control-group view-toggle" role="group" aria-label="Dashboard view">
            <span className="control-label">View</span>
            <div className="segmented-control">
              <button
                className={`view-btn ${viewMode === 'cards' ? 'active' : ''}`}
                onClick={() => setViewMode('cards')}
                aria-pressed={viewMode === 'cards'}
              >
                <span aria-hidden="true">▦</span> Reports
              </button>
              <button
                className={`view-btn ${viewMode === 'map' ? 'active' : ''}`}
                onClick={() => setViewMode('map')}
                aria-pressed={viewMode === 'map'}
              >
                <span aria-hidden="true">⌖</span> Terrain
              </button>
            </div>
          </div>

          <div className="control-rule" aria-hidden="true" />

          <div className="control-group time-toggle" role="group" aria-label="Forecast window">
            <span className="control-label">Window</span>
            <div className="segmented-control">
              {timeModes.map((mode) => (
                <button
                  key={mode}
                  className={`time-btn ${timeMode === mode ? 'active' : ''}`}
                  onClick={() => setTimeMode(mode)}
                  aria-pressed={timeMode === mode}
                >
                  {mode === 'now' ? 'Now' : `+${mode}`}
                </button>
              ))}
            </div>
          </div>

          <div className="control-rule pass-rule" aria-hidden="true" />

          <div className="control-group pass-filter" role="group" aria-label="Filter by ski pass">
            <span className="control-label">Access</span>
            <div className="pass-filter-list">
              <button
                className={passFilter === 'all' ? 'active' : ''}
                onClick={() => setPassFilter('all')}
                aria-pressed={passFilter === 'all'}
              >
                All <span>{resorts.length}</span>
              </button>
              {(Object.entries(passNames) as Array<[Resort['pass'], typeof passNames[string]]>).map(([id, pass]) => (
                <button
                  key={id}
                  className={passFilter === id ? 'active' : ''}
                  onClick={() => setPassFilter(id)}
                  aria-pressed={passFilter === id}
                  style={{ '--pass-color': pass.accent } as React.CSSProperties}
                >
                  {pass.name} <span>{passCounts[id]}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <main className="main">
        <Suspense fallback={<div className="view-loading"><span />Preparing mountain report…</div>}>
          {!isOnline ? (
            <OfflineView onTrailMapClick={setSelectedTrailMap} />
          ) : viewMode === 'map' ? (
            <ResortMap resorts={filteredResorts} />
          ) : (
            renderedSections
          )}
        </Suspense>
      </main>

      <footer className="footer">
        <div className="footer-brand">
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <path d="M3 38 17 15l7 11 6-9 15 21H3Z" />
          </svg>
          <div>
            <strong>Snowdesk / {config.name}</strong>
            <span>Weather and lift status by region.</span>
          </div>
        </div>
        <div className="footer-meta">
          <p className="data-source">
            Weather: {config.weatherSources.find(s => s.id === weatherSource)?.name || 'Open-Meteo'} · Lifts: Liftie.info
          </p>
          <p className="data-source build-time">Dispatch built {__BUILD_TIME__}</p>
        </div>
      </footer>

      {selectedTrailMap && (
        <Suspense fallback={<div className="modal-loading">Opening trail map…</div>}>
          <TrailMapModal
            resort={selectedTrailMap}
            onClose={() => setSelectedTrailMap(null)}
          />
        </Suspense>
      )}

      {selectedWebcamResort && (
        <Suspense fallback={<div className="modal-loading">Connecting to cameras…</div>}>
          <WebcamModal
            resort={selectedWebcamResort}
            onClose={() => setSelectedWebcamResort(null)}
          />
        </Suspense>
      )}

      {settingsOpen && (
        <Suspense fallback={<div className="modal-loading">Opening setup…</div>}>
          <SettingsModal
            isOpen
            onClose={() => setSettingsOpen(false)}
            units={units}
            onUnitsChange={handleUnitsChange}
            weatherSource={weatherSource}
            onSourceChange={handleSourceChange}
            orderedSections={orderedSections}
            onSectionsReorder={handleSectionsReorder}
            availableSections={config.areas}
            areaNames={areaNames}
            snowfallRankingsKey={SNOWFALL_RANKINGS_KEY}
            showChristmasToggle={shouldShowChristmasSettings()}
            christmasModeEnabled={christmasModeEnabled}
            onChristmasModeChange={handleChristmasModeChange}
          />
        </Suspense>
      )}
    </div>
  );
}

export default App;
