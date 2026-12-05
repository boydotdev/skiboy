import type { RegionConfig } from '../types';

export const northeastConfig: RegionConfig = {
  id: 'northeast',
  name: 'Northeast',
  timezone: 'America/New_York',
  locale: 'en-US',
  areas: ['white-mountains', 'vermont-north', 'vermont-central', 'vermont-south'],
  areaNames: {
    'white-mountains': 'White Mountains, NH',
    'vermont-north': 'Northern Vermont',
    'vermont-central': 'Central Vermont',
    'vermont-south': 'Southern Vermont',
  },
  weatherSources: [
    { id: 'open-meteo', name: 'Open-Meteo', description: 'High resolution global data' },
    { id: 'noaa', name: 'NOAA/NWS', description: 'US National Weather Service (reliable 3-4 days)' },
  ],
  defaultWeatherSource: 'open-meteo',
  defaultUnits: 'imperial',
  supportsNoaa: true,
  supportsScraping: false,
  userAgent: 'NortheastSkiApp/1.0',
};
