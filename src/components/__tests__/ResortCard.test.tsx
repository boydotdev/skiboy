import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ResortCard } from '../ResortCard';
import type { ResortWithWeather } from '../../types';

// Mock resort data
const mockResort: ResortWithWeather = {
  id: 'test-resort',
  name: 'Test Mountain',
  japaneseName: 'テストマウンテン',
  area: 'Test Area',
  pass: 'epic',
  latitude: 42.5,
  longitude: -71.5,
  elevation: {
    base: 1000,
    summit: 2000,
  },
  lifts: 10,
  runs: 50,
  website: 'https://test-resort.com',
  trailMapUrl: 'https://test-resort.com/trail-map',
  liftStatusUrl: 'https://test-resort.com/lifts',
  webcams: [
    {
      name: 'Base Cam',
      url: 'https://test-resort.com/cam1',
      type: 'image',
    },
    {
      name: 'Summit Cam',
      url: 'https://test-resort.com/cam2',
      type: 'image',
    },
  ],
  weather: {
    current: {
      temperature: -5,
      windSpeed: 15,
      snowfall: 2,
      precipitation: 2.5,
      weatherCode: 71,
    },
    hourly: {
      time: [],
      temperature: [],
      snowfall: [],
      snowDepth: [],
      windSpeed: [],
      windGusts: [],
      precipitation: [],
      precipitationProbability: [],
      weatherCode: [],
      visibility: [],
      cloudCover: [],
    },
    snowfall12h: 5,
    snowfall24h: 10,
    snowfall48h: 20,
    snowfall7d: 50,
    currentSnowDepth: 150,
    forecast24h: {
      avgTemperature: -3,
      maxWindSpeed: 20,
      maxWindGust: 30,
      totalSnowfall: 15,
      dominantWeatherCode: 71,
      avgPrecipProbability: 80,
      minVisibility: 1000,
      avgCloudCover: 90,
      snowTiming: {
        startsIn: 2,
        peakHour: 6,
        peakIntensity: 3,
        duration: 12,
      },
    },
    forecast48h: {
      avgTemperature: -4,
      maxWindSpeed: 25,
      maxWindGust: 35,
      totalSnowfall: 25,
      dominantWeatherCode: 73,
      avgPrecipProbability: 85,
      minVisibility: 800,
      avgCloudCover: 95,
      snowTiming: {
        startsIn: 4,
        peakHour: 24,
        peakIntensity: 4,
        duration: 18,
      },
    },
    forecast72h: {
      avgTemperature: -2,
      maxWindSpeed: 18,
      maxWindGust: 28,
      totalSnowfall: 30,
      dominantWeatherCode: 75,
      avgPrecipProbability: 75,
      minVisibility: 1200,
      avgCloudCover: 85,
      snowTiming: {
        startsIn: 6,
        peakHour: 48,
        peakIntensity: 2.5,
        duration: 24,
      },
    },
  },
  liftStatus: {
    open: 8,
    closed: 2,
    hold: 0,
    total: 10,
    percentage: 80,
    lifts: {
      'Lift 1': 'open',
      'Lift 2': 'closed',
    },
    lastUpdated: '2024-01-01T12:00:00Z',
  },
  loading: false,
  error: null,
};

describe('ResortCard', () => {
  it('should render resort name and Japanese name', () => {
    const mockOnTrailMapClick = vi.fn();
    const mockOnWebcamClick = vi.fn();

    render(
      <ResortCard
        resort={mockResort}
        units="metric"
        timeMode="now"
        onTrailMapClick={mockOnTrailMapClick}
        onWebcamClick={mockOnWebcamClick}
      />
    );

    expect(screen.getByText('Test Mountain')).toBeInTheDocument();
    expect(screen.getByText('テストマウンテン')).toBeInTheDocument();
  });

  it('should display pass badge', () => {
    const mockOnTrailMapClick = vi.fn();
    const mockOnWebcamClick = vi.fn();

    render(
      <ResortCard
        resort={mockResort}
        units="metric"
        timeMode="now"
        onTrailMapClick={mockOnTrailMapClick}
        onWebcamClick={mockOnWebcamClick}
      />
    );

    expect(screen.getByText('Epic')).toBeInTheDocument();
  });

  it('should display elevation in metric units', () => {
    const mockOnTrailMapClick = vi.fn();
    const mockOnWebcamClick = vi.fn();

    render(
      <ResortCard
        resort={mockResort}
        units="metric"
        timeMode="now"
        onTrailMapClick={mockOnTrailMapClick}
        onWebcamClick={mockOnWebcamClick}
      />
    );

    expect(screen.getByText('1000m - 2000m')).toBeInTheDocument();
  });

  it('should display elevation in imperial units', () => {
    const mockOnTrailMapClick = vi.fn();
    const mockOnWebcamClick = vi.fn();

    render(
      <ResortCard
        resort={mockResort}
        units="imperial"
        timeMode="now"
        onTrailMapClick={mockOnTrailMapClick}
        onWebcamClick={mockOnWebcamClick}
      />
    );

    expect(screen.getByText('3281ft - 6562ft')).toBeInTheDocument();
  });

  it('should display lift and run counts', () => {
    const mockOnTrailMapClick = vi.fn();
    const mockOnWebcamClick = vi.fn();

    render(
      <ResortCard
        resort={mockResort}
        units="metric"
        timeMode="now"
        onTrailMapClick={mockOnTrailMapClick}
        onWebcamClick={mockOnWebcamClick}
      />
    );

    expect(screen.getByText('10 lifts')).toBeInTheDocument();
    expect(screen.getByText('50 runs')).toBeInTheDocument();
  });

  it('should call onTrailMapClick when trail map button is clicked', async () => {
    const mockOnTrailMapClick = vi.fn();
    const mockOnWebcamClick = vi.fn();
    const user = userEvent.setup();

    render(
      <ResortCard
        resort={mockResort}
        units="metric"
        timeMode="now"
        onTrailMapClick={mockOnTrailMapClick}
        onWebcamClick={mockOnWebcamClick}
      />
    );

    const trailMapButton = screen.getByTitle('Trail Map');
    await user.click(trailMapButton);

    expect(mockOnTrailMapClick).toHaveBeenCalledTimes(1);
    expect(mockOnTrailMapClick).toHaveBeenCalledWith(mockResort);
  });

  it('should call onWebcamClick when webcam button is clicked', async () => {
    const mockOnTrailMapClick = vi.fn();
    const mockOnWebcamClick = vi.fn();
    const user = userEvent.setup();

    render(
      <ResortCard
        resort={mockResort}
        units="metric"
        timeMode="now"
        onTrailMapClick={mockOnTrailMapClick}
        onWebcamClick={mockOnWebcamClick}
      />
    );

    const webcamButton = screen.getByTitle('Webcams');
    await user.click(webcamButton);

    expect(mockOnWebcamClick).toHaveBeenCalledTimes(1);
    expect(mockOnWebcamClick).toHaveBeenCalledWith(mockResort);
  });

  it('should not render webcam button when no webcams exist', () => {
    const resortWithoutWebcams = { ...mockResort, webcams: undefined };
    const mockOnTrailMapClick = vi.fn();
    const mockOnWebcamClick = vi.fn();

    render(
      <ResortCard
        resort={resortWithoutWebcams}
        units="metric"
        timeMode="now"
        onTrailMapClick={mockOnTrailMapClick}
        onWebcamClick={mockOnWebcamClick}
      />
    );

    expect(screen.queryByTitle('Webcams')).not.toBeInTheDocument();
  });

  it('should display current weather data in metric units', () => {
    const mockOnTrailMapClick = vi.fn();
    const mockOnWebcamClick = vi.fn();

    render(
      <ResortCard
        resort={mockResort}
        units="metric"
        timeMode="now"
        onTrailMapClick={mockOnTrailMapClick}
        onWebcamClick={mockOnWebcamClick}
      />
    );

    expect(screen.getByText('-5°C')).toBeInTheDocument();
    expect(screen.getByText('15 km/h')).toBeInTheDocument();
    expect(screen.getByText('5.0 cm')).toBeInTheDocument();
  });

  it('should display current weather data in imperial units', () => {
    const mockOnTrailMapClick = vi.fn();
    const mockOnWebcamClick = vi.fn();

    render(
      <ResortCard
        resort={mockResort}
        units="imperial"
        timeMode="now"
        onTrailMapClick={mockOnTrailMapClick}
        onWebcamClick={mockOnWebcamClick}
      />
    );

    expect(screen.getByText('23°F')).toBeInTheDocument();
    expect(screen.getByText('9 mph')).toBeInTheDocument();
    expect(screen.getByText('2.0 in')).toBeInTheDocument();
  });

  it('should display forecast data when in forecast mode', () => {
    const mockOnTrailMapClick = vi.fn();
    const mockOnWebcamClick = vi.fn();

    render(
      <ResortCard
        resort={mockResort}
        units="metric"
        timeMode="24h"
        onTrailMapClick={mockOnTrailMapClick}
        onWebcamClick={mockOnWebcamClick}
      />
    );

    expect(screen.getByText('24h forecast:')).toBeInTheDocument();
    // Use getAllByText since "15.0 cm" appears multiple times (forecast summary and weather details)
    const snowAmounts = screen.getAllByText('15.0 cm');
    expect(snowAmounts.length).toBeGreaterThan(0);
  });

  it('should display lift status', () => {
    const mockOnTrailMapClick = vi.fn();
    const mockOnWebcamClick = vi.fn();

    render(
      <ResortCard
        resort={mockResort}
        units="metric"
        timeMode="now"
        onTrailMapClick={mockOnTrailMapClick}
        onWebcamClick={mockOnWebcamClick}
      />
    );

    expect(screen.getByText('8/10')).toBeInTheDocument();
  });

  it('should display loading state when weather is loading', () => {
    const loadingResort = { ...mockResort, loading: true };
    const mockOnTrailMapClick = vi.fn();
    const mockOnWebcamClick = vi.fn();

    render(
      <ResortCard
        resort={loadingResort}
        units="metric"
        timeMode="now"
        onTrailMapClick={mockOnTrailMapClick}
        onWebcamClick={mockOnWebcamClick}
      />
    );

    expect(screen.getByText('Loading weather data...')).toBeInTheDocument();
  });

  it('should handle time mode changes via swipe', async () => {
    const mockOnTrailMapClick = vi.fn();
    const mockOnWebcamClick = vi.fn();
    const mockOnSwipeTime = vi.fn();

    const { container } = render(
      <ResortCard
        resort={mockResort}
        units="metric"
        timeMode="now"
        onTrailMapClick={mockOnTrailMapClick}
        onWebcamClick={mockOnWebcamClick}
        onSwipeTime={mockOnSwipeTime}
      />
    );

    const card = container.querySelector('.resort-card');
    expect(card).toBeInTheDocument();

    // Simulate swipe left (move to next time period)
    if (card) {
      // Create proper touch objects with all required properties
      const createTouch = (clientX: number, clientY: number) => ({
        clientX,
        clientY,
        identifier: 0,
        pageX: clientX,
        pageY: clientY,
        screenX: clientX,
        screenY: clientY,
        target: card,
        radiusX: 0,
        radiusY: 0,
        rotationAngle: 0,
        force: 1,
      } as Touch);

      const touchStartEvent = new TouchEvent('touchstart', {
        touches: [createTouch(200, 100)],
        bubbles: true,
        cancelable: true,
      });
      const touchEndEvent = new TouchEvent('touchend', {
        changedTouches: [createTouch(100, 100)],
        bubbles: true,
        cancelable: true,
      });

      card.dispatchEvent(touchStartEvent);
      card.dispatchEvent(touchEndEvent);

      expect(mockOnSwipeTime).toHaveBeenCalledWith('left');
    }
  });

});
