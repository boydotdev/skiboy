import { useState, useEffect, useCallback } from 'react';
import type { Resort, Webcam } from '../types';

interface Props {
  resort: Resort | null;
  onClose: () => void;
}

function WebcamModalInner({ resort, onClose }: Props) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [imageKey, setImageKey] = useState(0);

  const webcams = resort?.webcams || [];
  const currentCam = webcams[selectedIndex];

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (resort) {
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = '';
      };
    }
  }, [resort]);

  // Keyboard navigation
  useEffect(() => {
    if (!resort) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isFullscreen) {
          setIsFullscreen(false);
        } else {
          onClose();
        }
      } else if (e.key === 'ArrowLeft') {
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : webcams.length - 1));
      } else if (e.key === 'ArrowRight') {
        setSelectedIndex((prev) => (prev < webcams.length - 1 ? prev + 1 : 0));
      } else if (e.key === 'f' || e.key === 'F') {
        setIsFullscreen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [resort, onClose, webcams.length, isFullscreen]);

  // Refresh image for image-type webcams
  const refreshImage = useCallback(() => {
    setImageKey((prev) => prev + 1);
  }, []);

  if (!resort || webcams.length === 0) return null;

  const renderWebcam = (cam: Webcam) => {
    switch (cam.type) {
      case 'youtube':
        return (
          <iframe
            src={`${cam.url}?autoplay=1&mute=1`}
            title={cam.name}
            className="webcam-frame"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        );
      case 'iframe':
      case 'brownrice':
        return (
          <iframe
            src={cam.url}
            title={cam.name}
            className="webcam-frame"
            allowFullScreen
          />
        );
      case 'image': {
        // Use proxy to bypass hotlink protection
        const proxyUrl = `/api/webcam?url=${encodeURIComponent(cam.url)}&t=${imageKey}`;
        return (
          <div className="webcam-image-container">
            <img
              src={proxyUrl}
              alt={cam.name}
              className="webcam-image"
            />
            <button className="webcam-refresh" onClick={refreshImage} title="Refresh image">
              Refresh
            </button>
          </div>
        );
      }
      default:
        return null;
    }
  };

  return (
    <div
      className={`modal-overlay webcam-modal-overlay ${isFullscreen ? 'fullscreen' : ''}`}
      onClick={isFullscreen ? undefined : onClose}
    >
      <div
        className={`modal-content webcam-modal ${isFullscreen ? 'fullscreen' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className={`modal-header webcam-header ${isFullscreen ? 'hidden' : ''}`}>
          <div className="webcam-header-info">
            <h2>{resort.name} Webcams</h2>
            <span className="webcam-count">{webcams.length} cameras</span>
          </div>
          <div className="modal-header-actions">
            <button
              className="webcam-fullscreen-btn"
              onClick={() => setIsFullscreen(true)}
              title="Fullscreen (F)"
            >
              Fullscreen
            </button>
            <button className="modal-close" onClick={onClose}>
              &times;
            </button>
          </div>
        </div>

        {/* Camera selector tabs */}
        <div className={`webcam-tabs ${isFullscreen ? 'floating' : ''}`}>
          {webcams.map((cam, index) => (
            <button
              key={index}
              className={`webcam-tab ${index === selectedIndex ? 'active' : ''}`}
              onClick={() => setSelectedIndex(index)}
            >
              {cam.name}
            </button>
          ))}
        </div>

        {/* Main content area */}
        <div className={`modal-body webcam-body ${isFullscreen ? 'fullscreen' : ''}`}>
          {isFullscreen && (
            <div className="webcam-fullscreen-controls">
              <button
                className="webcam-exit-fullscreen"
                onClick={() => setIsFullscreen(false)}
              >
                Exit Fullscreen
              </button>
              <button className="modal-close" onClick={onClose}>
                &times;
              </button>
            </div>
          )}

          {/* Navigation arrows */}
          {webcams.length > 1 && (
            <>
              <button
                className="webcam-nav webcam-nav-prev"
                onClick={() => setSelectedIndex((prev) => (prev > 0 ? prev - 1 : webcams.length - 1))}
                title="Previous camera"
              >
                &lt;
              </button>
              <button
                className="webcam-nav webcam-nav-next"
                onClick={() => setSelectedIndex((prev) => (prev < webcams.length - 1 ? prev + 1 : 0))}
                title="Next camera"
              >
                &gt;
              </button>
            </>
          )}

          {/* Webcam display */}
          <div className="webcam-display">
            {currentCam && renderWebcam(currentCam)}
          </div>

          {/* Current camera name overlay */}
          <div className="webcam-name-overlay">
            {currentCam?.name}
          </div>
        </div>

        {/* Footer */}
        {!isFullscreen && (
          <div className="modal-footer webcam-footer">
            <a
              href={resort.webcamUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="resort-link"
            >
              View All Cams on Website
            </a>
          </div>
        )}
      </div>
    </div>
  );
}

// Wrapper component that uses key to reset state when resort changes
export function WebcamModal({ resort, onClose }: Props) {
  // Using resort ID as key forces remount and state reset when resort changes
  return <WebcamModalInner key={resort?.id} resort={resort} onClose={onClose} />;
}
