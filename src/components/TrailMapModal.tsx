import { useState, useRef, useEffect } from 'react';
import type { Resort } from '../types';

interface Props {
  resort: Resort | null;
  onClose: () => void;
}

// Internal component that handles the modal logic
function TrailMapModalInner({ resort, onClose }: { resort: Resort; onClose: () => void }) {
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isPinching, setIsPinching] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const initialDistance = useRef<number | null>(null);
  const initialScale = useRef(1);
  const lastPosition = useRef({ x: 0, y: 0 });
  const isPanning = useRef(false);
  const lastTouch = useRef({ x: 0, y: 0 });

  // Prevent body scroll when modal is open
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  const isPdf = resort.trailMapImage?.endsWith('.pdf');

  const getDistance = (touches: React.TouchList) => {
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.sqrt(dx * dx + dy * dy);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      // Pinch start
      e.preventDefault();
      initialDistance.current = getDistance(e.touches);
      initialScale.current = scale;
      setIsPinching(true);
    } else if (e.touches.length === 1 && scale > 1) {
      // Pan start (only when zoomed in)
      isPanning.current = true;
      lastTouch.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
      };
      lastPosition.current = { ...position };
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && initialDistance.current !== null) {
      // Pinch zoom
      e.preventDefault();
      const currentDistance = getDistance(e.touches);
      const scaleChange = currentDistance / initialDistance.current;
      const newScale = Math.min(Math.max(initialScale.current * scaleChange, 1), 5);
      setScale(newScale);

      // Reset position if zooming back to 1
      if (newScale === 1) {
        setPosition({ x: 0, y: 0 });
      }
    } else if (e.touches.length === 1 && isPanning.current && scale > 1) {
      // Panning
      e.preventDefault();
      const deltaX = e.touches[0].clientX - lastTouch.current.x;
      const deltaY = e.touches[0].clientY - lastTouch.current.y;

      // Limit panning based on scale
      const maxPan = (scale - 1) * 150;
      const newX = Math.min(Math.max(lastPosition.current.x + deltaX, -maxPan), maxPan);
      const newY = Math.min(Math.max(lastPosition.current.y + deltaY, -maxPan), maxPan);

      setPosition({ x: newX, y: newY });
      lastTouch.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
      };
      lastPosition.current = { x: newX, y: newY };
    }
  };

  const handleTouchEnd = () => {
    initialDistance.current = null;
    isPanning.current = false;
    setIsPinching(false);
  };

  const resetZoom = () => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
  };

  const isZoomed = scale > 1;

  return (
    <div
      className={`modal-overlay ${isZoomed ? 'zoomed' : ''}`}
      onClick={isZoomed ? undefined : onClose}
    >
      <div
        className={`modal-content ${isZoomed ? 'zoomed' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        {!isZoomed && (
          <div className="modal-header">
            <h2>{resort.name} Trail Map</h2>
            <div className="modal-header-actions">
              <button className="modal-close" onClick={onClose}>
                &times;
              </button>
            </div>
          </div>
        )}
        <div
          className={`modal-body ${isZoomed ? 'zoomed' : ''}`}
          ref={containerRef}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          {isZoomed && (
            <div className="zoom-controls">
              <button className="zoom-reset" onClick={resetZoom}>
                Exit Zoom
              </button>
              <button className="modal-close" onClick={onClose}>
                &times;
              </button>
            </div>
          )}
          {resort.trailMapImage ? (
            isPdf ? (
              <iframe
                src={resort.trailMapImage}
                title={`${resort.name} Trail Map`}
                className="trail-map-pdf"
              />
            ) : (
              <>
                {!imageLoaded && (
                  <div className="trail-map-loading">
                    <div className="loading-spinner" />
                    <span>Loading map...</span>
                  </div>
                )}
                <img
                  src={resort.trailMapImage}
                  alt={`${resort.name} Trail Map`}
                  className={`trail-map-image ${isZoomed ? 'zoomed' : ''} ${!imageLoaded ? 'loading' : ''}`}
                  style={{
                    transform: `scale(${scale}) translate(${position.x / scale}px, ${position.y / scale}px)`,
                    transition: isPinching ? 'none' : 'transform 0.1s ease-out',
                  }}
                  draggable={false}
                  onLoad={() => setImageLoaded(true)}
                />
              </>
            )
          ) : (
            <div className="no-map">
              <p>Trail map not available offline.</p>
              <a
                href={resort.trailMapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="external-link"
              >
                View on resort website
              </a>
            </div>
          )}
        </div>
        {!isZoomed && (
          <div className="modal-footer">
            <a
              href={resort.trailMapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="resort-link"
            >
              View Full Map on Website
            </a>
          </div>
        )}
      </div>
    </div>
  );
}

// Wrapper component that uses key pattern to reset state when resort changes
export function TrailMapModal({ resort, onClose }: Props) {
  if (!resort) return null;
  return <TrailMapModalInner key={resort.id} resort={resort} onClose={onClose} />;
}
