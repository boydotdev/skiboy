import type { RegionConfig } from '../types';

export const coloradoConfig: RegionConfig = {
  id: 'colorado',
  name: 'Colorado',
  timezone: 'America/Denver',
  locale: 'en-US',
  areas: ['summit', 'vail', 'aspen', 'front-range', 'steamboat', 'southwest'],
  areaNames: {
    'summit': 'Summit County',
    'vail': 'Vail Valley',
    'aspen': 'Aspen Area',
    'front-range': 'Front Range',
    'steamboat': 'Steamboat',
    'southwest': 'Southwest Colorado',
  },
  weatherSources: [
    { id: 'open-meteo', name: 'Open-Meteo', description: 'High resolution global data' },
    { id: 'noaa', name: 'NOAA/NWS', description: 'US National Weather Service (reliable 3-4 days)' },
  ],
  defaultWeatherSource: 'open-meteo',
  defaultUnits: 'imperial',
  supportsNoaa: true,
  supportsScraping: false,
  userAgent: 'ColoradoSkiApp/1.0',
};
