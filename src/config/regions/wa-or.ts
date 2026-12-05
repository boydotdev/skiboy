import type { RegionConfig } from '../types';

export const waOrConfig: RegionConfig = {
  id: 'wa-or',
  name: 'Pacific Northwest',
  timezone: 'America/Los_Angeles',
  locale: 'en-US',
  areas: ['mt-hood', 'wa-central', 'wa-north', 'or-cascades'],
  areaNames: {
    'mt-hood': 'Mt Hood Area',
    'wa-central': 'Washington - Central',
    'wa-north': 'Washington - North',
    'or-cascades': 'Oregon Cascades',
  },
  weatherSources: [
    { id: 'open-meteo', name: 'Open-Meteo', description: 'High resolution global data' },
    { id: 'noaa', name: 'NOAA/NWS', description: 'US National Weather Service (reliable 3-4 days)' },
  ],
  defaultWeatherSource: 'open-meteo',
  defaultUnits: 'imperial',
  supportsNoaa: true,
  supportsScraping: false,
  userAgent: 'PNWSkiApp/1.0',
};
