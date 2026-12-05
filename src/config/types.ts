// Region configuration types

export type RegionId = 'colorado' | 'japan' | 'wa-or' | 'northeast';

export type WeatherSourceId = 'open-meteo' | 'noaa';

export interface WeatherSourceConfig {
  id: WeatherSourceId;
  name: string;
  description: string;
}

export interface RegionConfig {
  id: RegionId;
  name: string;
  timezone: string;
  locale: string;
  areas: string[];
  areaNames: Record<string, string>;
  weatherSources: WeatherSourceConfig[];
  defaultWeatherSource: WeatherSourceId;
  defaultUnits: 'metric' | 'imperial';
  supportsNoaa: boolean;
  supportsScraping: boolean;
  userAgent: string;
}
