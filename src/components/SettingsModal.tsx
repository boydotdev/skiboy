import { useCallback, useEffect, useState } from 'react';
import type { Units } from '../types';
import { config } from '../config';
import type { WeatherSourceId } from '../config';
import { resorts } from '../data/resorts';
import { clearTrailMapCache, getCachedTrailMapUrls, preloadTrailMaps } from '../utils/imagePreloader';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  units: Units;
  onUnitsChange: (units: Units) => void;
  weatherSource: WeatherSourceId;
  onSourceChange: (source: WeatherSourceId) => void;
  orderedSections: string[];
  onSectionsReorder: (sections: string[]) => void;
  availableSections: string[];
  areaNames: Record<string, string>;
  snowfallRankingsKey: string;
  showChristmasToggle?: boolean;
  christmasModeEnabled?: boolean;
  onChristmasModeChange?: (enabled: boolean) => void;
}

export function SettingsModal({
  isOpen,
  onClose,
  units,
  onUnitsChange,
  weatherSource,
  onSourceChange,
  orderedSections,
  onSectionsReorder,
  areaNames,
  snowfallRankingsKey,
  showChristmasToggle = false,
  christmasModeEnabled = true,
  onChristmasModeChange,
}: SettingsModalProps) {
  const [draggedSection, setDraggedSection] = useState<string | null>(null);
  const [dragOverSection, setDragOverSection] = useState<string | null>(null);
  const [cachedMapCount, setCachedMapCount] = useState<number | null>(null);
  const [mapDownload, setMapDownload] = useState<{ loaded: number; total: number } | null>(null);
  const [offlineMessage, setOfflineMessage] = useState('');

  const trailMapCount = resorts.filter((resort) => resort.trailMapImage).length;

  const refreshCachedMapCount = useCallback(async () => {
    const cached = await getCachedTrailMapUrls(resorts);
    setCachedMapCount(cached.size);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    let active = true;
    getCachedTrailMapUrls(resorts).then((cached) => {
      if (active) setCachedMapCount(cached.size);
    });

    return () => {
      active = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSettingsDragStart = (section: string) => {
    setDraggedSection(section);
  };

  const handleSettingsDragOver = (e: React.DragEvent, section: string) => {
    e.preventDefault();
    if (draggedSection && draggedSection !== section) {
      setDragOverSection(section);
    }
  };

  const handleSettingsDragLeave = () => {
    setDragOverSection(null);
  };

  const handleSettingsDrop = (targetSection: string) => {
    if (!draggedSection || draggedSection === targetSection) {
      setDraggedSection(null);
      setDragOverSection(null);
      return;
    }

    const newOrder = [...orderedSections];
    const draggedIndex = newOrder.indexOf(draggedSection);
    const targetIndex = newOrder.indexOf(targetSection);

    newOrder.splice(draggedIndex, 1);
    newOrder.splice(targetIndex, 0, draggedSection);

    onSectionsReorder(newOrder);
    setDraggedSection(null);
    setDragOverSection(null);
  };

  const handleSettingsDragEnd = () => {
    setDraggedSection(null);
    setDragOverSection(null);
  };

  const moveSection = (section: string, direction: 'up' | 'down') => {
    const index = orderedSections.indexOf(section);
    if (direction === 'up' && index > 0) {
      const newOrder = [...orderedSections];
      [newOrder[index - 1], newOrder[index]] = [newOrder[index], newOrder[index - 1]];
      onSectionsReorder(newOrder);
    } else if (direction === 'down' && index < orderedSections.length - 1) {
      const newOrder = [...orderedSections];
      [newOrder[index], newOrder[index + 1]] = [newOrder[index + 1], newOrder[index]];
      onSectionsReorder(newOrder);
    }
  };

  const getSectionName = (section: string) => {
    if (section === snowfallRankingsKey) {
      return 'Snowfall Rankings';
    }
    return areaNames[section] || section;
  };

  const handleSaveOfflineMaps = async () => {
    setOfflineMessage('');
    setMapDownload({ loaded: 0, total: trailMapCount });

    await preloadTrailMaps(resorts, {
      onProgress: (loaded, total) => setMapDownload({ loaded, total }),
      onError: () => setOfflineMessage('Some maps could not be saved. You can retry at any time.'),
    });

    await refreshCachedMapCount();
    setMapDownload(null);
    setOfflineMessage((message) => message || 'This region is ready for offline use.');
  };

  const handleClearOfflineMaps = async () => {
    await clearTrailMapCache();
    setCachedMapCount(0);
    setOfflineMessage('Saved trail maps removed from this device.');
  };

  return (
    <div className="settings-modal-overlay" onClick={onClose}>
      <div className="settings-modal" onClick={(e) => e.stopPropagation()}>
        <div className="settings-header">
          <h2>Settings</h2>
          <button className="settings-close" onClick={onClose}>×</button>
        </div>

        <div className="settings-section">
          <h3>Units</h3>
          <div className="settings-toggle">
            <button
              className={`settings-option ${units === 'imperial' ? 'active' : ''}`}
              onClick={() => onUnitsChange('imperial')}
            >
              °F / in
            </button>
            <button
              className={`settings-option ${units === 'metric' ? 'active' : ''}`}
              onClick={() => onUnitsChange('metric')}
            >
              °C / cm
            </button>
          </div>
        </div>

        {config.weatherSources.length > 1 && (
          <div className="settings-section">
            <h3>Weather Source</h3>
            <div className="settings-toggle">
              {config.weatherSources.map((source) => (
                <button
                  key={source.id}
                  className={`settings-option ${weatherSource === source.id ? 'active' : ''}`}
                  onClick={() => onSourceChange(source.id)}
                  title={source.description}
                >
                  {source.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {showChristmasToggle && onChristmasModeChange && (
          <div className="settings-section">
            <h3>Christmas Mode</h3>
            <div className="settings-toggle">
              <button
                className={`settings-option ${christmasModeEnabled ? 'active' : ''}`}
                onClick={() => onChristmasModeChange(true)}
              >
                On
              </button>
              <button
                className={`settings-option ${!christmasModeEnabled ? 'active' : ''}`}
                onClick={() => onChristmasModeChange(false)}
              >
                Off
              </button>
            </div>
          </div>
        )}

        <div className="settings-section offline-settings">
          <div className="offline-settings-heading">
            <div>
              <h3>Offline maps</h3>
              <p className="settings-hint">Download only when you choose—no large background transfer.</p>
            </div>
            <span className="offline-count">
              {cachedMapCount === null ? 'Checking…' : `${cachedMapCount} / ${trailMapCount} saved`}
            </span>
          </div>
          {mapDownload && (
            <div className="offline-progress" aria-live="polite">
              <span style={{ width: `${mapDownload.total ? (mapDownload.loaded / mapDownload.total) * 100 : 0}%` }} />
              <strong>Saving {mapDownload.loaded} of {mapDownload.total}</strong>
            </div>
          )}
          <div className="offline-actions">
            <button
              className="offline-save-btn"
              onClick={handleSaveOfflineMaps}
              disabled={mapDownload !== null || cachedMapCount === trailMapCount}
            >
              {cachedMapCount === trailMapCount ? 'Region saved' : 'Save region offline'}
            </button>
            <button
              className="offline-clear-btn"
              onClick={handleClearOfflineMaps}
              disabled={!cachedMapCount || mapDownload !== null}
            >
              Clear
            </button>
          </div>
          {offlineMessage && <p className="offline-status" role="status">{offlineMessage}</p>}
        </div>

        <div className="settings-section">
          <h3>Section Order</h3>
          <p className="settings-hint">Drag to reorder sections</p>
          <div className="settings-section-list">
            {orderedSections.map((section, index) => {
              const isSnowfallRankings = section === snowfallRankingsKey;
              const isDragging = draggedSection === section;
              const isDragOver = dragOverSection === section;

              return (
                <div
                  key={section}
                  className={`settings-section-item ${isDragging ? 'dragging' : ''} ${isDragOver ? 'drag-over' : ''} ${isSnowfallRankings ? 'snowfall-item' : ''}`}
                  draggable
                  onDragStart={() => handleSettingsDragStart(section)}
                  onDragOver={(e) => handleSettingsDragOver(e, section)}
                  onDragLeave={handleSettingsDragLeave}
                  onDrop={() => handleSettingsDrop(section)}
                  onDragEnd={handleSettingsDragEnd}
                >
                  <div className="settings-section-drag-handle">
                    <span className="drag-dots">⋮⋮</span>
                  </div>
                  <span className="settings-section-name">
                    {isSnowfallRankings && <span className="section-icon">📊</span>}
                    {getSectionName(section)}
                  </span>
                  <div className="settings-section-arrows">
                    <button
                      className="settings-arrow-btn"
                      onClick={(e) => { e.stopPropagation(); moveSection(section, 'up'); }}
                      disabled={index === 0}
                    >
                      ▲
                    </button>
                    <button
                      className="settings-arrow-btn"
                      onClick={(e) => { e.stopPropagation(); moveSection(section, 'down'); }}
                      disabled={index === orderedSections.length - 1}
                    >
                      ▼
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
