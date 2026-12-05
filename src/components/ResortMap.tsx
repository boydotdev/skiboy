import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { Icon, LatLngBounds } from 'leaflet';
import type { Resort } from '../types';
import { passNames } from '../data/resorts';
import 'leaflet/dist/leaflet.css';

interface Props {
  resorts: Resort[];
  onSelectResort?: (resort: Resort) => void;
}

// Custom marker icon
const createIcon = (color: string) => new Icon({
  iconUrl: `data:image/svg+xml,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="32" height="32">
      <path fill="${color}" stroke="#fff" stroke-width="1" d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
    </svg>
  `)}`,
  iconSize: [32, 32],
  iconAnchor: [16, 32],
  popupAnchor: [0, -32],
});

export function ResortMap({ resorts, onSelectResort }: Props) {
  // Calculate bounds to fit all resorts
  const lats = resorts.map(r => r.latitude);
  const lngs = resorts.map(r => r.longitude);
  const bounds = new LatLngBounds(
    [Math.min(...lats) - 0.5, Math.min(...lngs) - 0.5],
    [Math.max(...lats) + 0.5, Math.max(...lngs) + 0.5]
  );

  const getDirectionsUrl = (resort: Resort) => {
    return `https://www.google.com/maps/dir/?api=1&destination=${resort.latitude},${resort.longitude}&destination_place_id=${encodeURIComponent(resort.name)}`;
  };

  return (
    <div className="map-container">
      <MapContainer
        bounds={bounds}
        scrollWheelZoom={true}
        style={{ height: '100%', width: '100%', borderRadius: '12px' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {resorts.map((resort) => {
          const pass = passNames[resort.pass];
          return (
            <Marker
              key={resort.id}
              position={[resort.latitude, resort.longitude]}
              icon={createIcon(pass.color)}
              eventHandlers={{
                click: () => onSelectResort?.(resort),
              }}
            >
              <Popup>
                <div className="map-popup">
                  <strong>{resort.name}</strong>
                  <span className="popup-japanese">{resort.japaneseName}</span>
                  <span className="popup-pass" style={{ color: pass.color }}>
                    {pass.name}
                  </span>
                  <div className="popup-stats">
                    {resort.lifts} lifts • {resort.runs} runs
                  </div>
                  <div className="popup-actions">
                    <a
                      href={getDirectionsUrl(resort)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="directions-btn"
                    >
                      Get Directions
                    </a>
                    <a
                      href={resort.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="website-btn"
                    >
                      Website
                    </a>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
