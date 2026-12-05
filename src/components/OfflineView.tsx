import { useEffect, useState } from 'react';
import { resorts } from '../data/resorts';
import type { Resort } from '../types';
import { getCachedTrailMapUrls } from '../utils/imagePreloader';

interface Props {
  onTrailMapClick: (resort: Resort) => void;
}

export function OfflineView({ onTrailMapClick }: Props) {
  const [cachedMapUrls, setCachedMapUrls] = useState<Set<string> | null>(null);

  useEffect(() => {
    let active = true;
    getCachedTrailMapUrls(resorts).then((urls) => {
      if (active) setCachedMapUrls(urls);
    });
    return () => {
      active = false;
    };
  }, []);

  const resortsWithMaps = cachedMapUrls
    ? resorts.filter((resort) => resort.trailMapImage && cachedMapUrls.has(resort.trailMapImage))
    : [];

  return (
    <div className="offline-view">
      <div className="offline-message">
        <span className="offline-kicker">Offline field kit</span>
        <h2>No network. Keep navigating.</h2>
        <p>Maps saved on this device are ready below.</p>
      </div>

      <div className="offline-maps">
        <h3>Saved trail maps <span>{resortsWithMaps.length}</span></h3>
        {cachedMapUrls === null ? (
          <div className="offline-empty">Checking this device…</div>
        ) : resortsWithMaps.length > 0 ? (
          <div className="offline-resort-list">
            {resortsWithMaps.map((resort) => (
            <button
              key={resort.id}
              className="offline-resort-btn"
              onClick={() => onTrailMapClick(resort)}
            >
              <span className="resort-name">{resort.name}</span>
              <span className="view-map">View Map</span>
            </button>
            ))}
          </div>
        ) : (
          <div className="offline-empty">
            No trail maps have been saved yet. Reconnect and use Setup → Offline maps to download this region.
          </div>
        )}
      </div>
    </div>
  );
}
