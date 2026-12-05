import type { RegionConfig, RegionId } from './types';
import { config as activeRegionConfig } from 'virtual:region-config';

export type { RegionConfig, RegionId, WeatherSourceId, WeatherSourceConfig } from './types';

export const config: RegionConfig = activeRegionConfig;
export const currentRegion: RegionId = activeRegionConfig.id;

export const regionSites: Array<{ id: RegionId; label: string; href: string }> = [
  { id: 'wa-or', label: 'PNW', href: 'https://ski.boy.dev' },
  { id: 'japan', label: 'Japan', href: 'https://jp.example.com' },
  { id: 'colorado', label: 'Colorado', href: 'https://colorado.example.com' },
  { id: 'northeast', label: 'Northeast', href: 'https://northeast.example.com' },
];
