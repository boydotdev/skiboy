import type { RegionConfig } from '../types';

export const japanConfig: RegionConfig = {
  id: 'japan',
  name: 'Japan',
  timezone: 'Asia/Tokyo',
  locale: 'ja-JP',
  areas: ['niseko', 'otaru', 'asahikawa'],
  areaNames: {
    'niseko': 'Niseko Area',
    'otaru': 'Otaru Area',
    'asahikawa': 'Asahikawa Area',
  },
  weatherSources: [
    { id: 'open-meteo', name: 'Open-Meteo', description: 'High resolution global data' },
  ],
  defaultWeatherSource: 'open-meteo',
  defaultUnits: 'metric',
  supportsNoaa: false,
  supportsScraping: true,
  userAgent: 'JapanSkiApp/1.0',
};
